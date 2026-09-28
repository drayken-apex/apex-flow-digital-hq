// MailProvider over plain SMTP, so outbound mail can run through any server we
// control (or any relay we choose) instead of a hosted email product.
//
// Deliberately small: connect, optional STARTTLS, optional AUTH LOGIN, send one
// message, quit. No queueing here — the worker owns retries.

import { createConnection, type Socket } from "node:net";
import { connect as tlsConnect, type TLSSocket } from "node:tls";
import { randomUUID } from "node:crypto";

import { env } from "../env.js";
import { type MailProvider, unconfigured } from "./types.js";

type AnySocket = Socket | TLSSocket;

class SmtpSession {
  private socket: AnySocket;
  private buffer = "";
  private waiter?: { resolve: (line: string) => void; reject: (err: Error) => void };

  constructor(socket: AnySocket) {
    this.socket = socket;
    this.attach();
  }

  private attach() {
    this.socket.setEncoding("utf8");
    this.socket.on("data", (chunk: string) => {
      this.buffer += chunk;
      // A complete reply ends with "NNN " (space, not hyphen) on the last line.
      const match = /^(?:\d{3}-[^\n]*\n)*(\d{3}) [^\n]*\r?\n$/m.exec(this.buffer);
      if (match && this.waiter) {
        const reply = this.buffer;
        this.buffer = "";
        const waiter = this.waiter;
        this.waiter = undefined;
        waiter.resolve(reply);
      }
    });
    this.socket.on("error", (err) => this.waiter?.reject(err instanceof Error ? err : new Error(String(err))));
  }

  read(): Promise<string> {
    return new Promise((resolve, reject) => {
      this.waiter = { resolve, reject };
      setTimeout(() => this.waiter?.reject(new Error("SMTP timeout")), 20_000);
    });
  }

  async send(command: string, expect: number): Promise<string> {
    this.socket.write(`${command}\r\n`);
    const reply = await this.read();
    const code = Number(reply.trim().slice(-reply.trim().length).match(/(\d{3}) [^\n]*$/)?.[1] ?? 0);
    if (code !== expect && Math.floor(code / 100) !== Math.floor(expect / 100)) {
      throw new Error(`SMTP ${command.split(" ")[0]} failed: ${reply.trim().slice(0, 200)}`);
    }
    return reply;
  }

  /** Upgrades the connection after a successful STARTTLS. */
  upgrade(host: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const plain = this.socket as Socket;
      plain.removeAllListeners("data");
      const secure = tlsConnect({ socket: plain, servername: host, rejectUnauthorized: true }, () => {
        this.socket = secure;
        this.buffer = "";
        this.attach();
        resolve();
      });
      secure.once("error", reject);
    });
  }

  close() {
    try {
      this.socket.write("QUIT\r\n");
      this.socket.end();
    } catch {
      /* closing is best-effort */
    }
  }
}

function connectSocket(host: string, port: number, secure: boolean): Promise<AnySocket> {
  return new Promise((resolve, reject) => {
    const socket = secure
      ? tlsConnect({ host, port, servername: host, rejectUnauthorized: true }, () => resolve(socket))
      : createConnection({ host, port }, () => resolve(socket));
    socket.once("error", reject);
  });
}

function encodeHeader(value: string): string {
  // RFC 2047 so non-ASCII subjects survive.
  return /^[\x20-\x7e]*$/.test(value) ? value : `=?UTF-8?B?${Buffer.from(value, "utf8").toString("base64")}?=`;
}

export function smtpMailProvider(): MailProvider {
  const host = env.smtpHost;
  if (!host) {
    return unconfigured<MailProvider>(
      "MailProvider",
      "send({to, subject, html, from}) — set APEX_SMTP_HOST, APEX_SMTP_PORT, APEX_MAIL_FROM",
    );
  }
  const port = env.smtpPort;
  const defaultFrom = env.smtpFrom;

  return {
    name: "MailProvider",
    implementation: `smtp (${host}:${port})`,
    // Only our own relay counts as self-hosted; a third-party relay does not.
    selfHosted: !/\.(sendgrid|mailgun|postmarkapp|resend|amazonses|sparkpostmail)\./i.test(host),

    async health() {
      if (!defaultFrom) return { ok: false, detail: "APEX_MAIL_FROM is not set" };
      try {
        const socket = await connectSocket(host, port, env.smtpSecure);
        const session = new SmtpSession(socket);
        await session.read(); // greeting
        await session.send(`EHLO apex-core`, 250);
        session.close();
        return { ok: true, detail: `${host}:${port} accepted EHLO` };
      } catch (err) {
        return { ok: false, detail: err instanceof Error ? err.message : String(err) };
      }
    },

    async send({ to, subject, html, from }) {
      const sender = from ?? defaultFrom;
      if (!sender) throw new Error("no sender address configured (APEX_MAIL_FROM)");
      const senderAddress = /<([^>]+)>/.exec(sender)?.[1] ?? sender;

      const socket = await connectSocket(host, port, env.smtpSecure);
      const session = new SmtpSession(socket);
      try {
        await session.read(); // greeting
        const ehlo = await session.send("EHLO apex-core", 250);

        if (!env.smtpSecure && !/STARTTLS/i.test(ehlo)) {
          throw new Error("SMTP relay must support STARTTLS or implicit TLS");
        }
        if (!env.smtpSecure) {
          await session.send("STARTTLS", 220);
          await session.upgrade(host);
          await session.send("EHLO apex-core", 250);
        }

        if (env.smtpUser && env.smtpPassword) {
          await session.send("AUTH LOGIN", 334);
          await session.send(Buffer.from(env.smtpUser, "utf8").toString("base64"), 334);
          await session.send(Buffer.from(env.smtpPassword, "utf8").toString("base64"), 235);
        }

        await session.send(`MAIL FROM:<${senderAddress}>`, 250);
        await session.send(`RCPT TO:<${to}>`, 250);
        await session.send("DATA", 354);

        const messageId = `<${randomUUID()}@apex-core>`;
        const body = [
          `From: ${sender}`,
          `To: ${to}`,
          `Subject: ${encodeHeader(subject)}`,
          `Message-ID: ${messageId}`,
          `Date: ${new Date().toUTCString()}`,
          "MIME-Version: 1.0",
          'Content-Type: text/html; charset="utf-8"',
          "Content-Transfer-Encoding: base64",
          "",
          Buffer.from(html, "utf8").toString("base64").replace(/(.{76})/g, "$1\r\n"),
          ".",
        ].join("\r\n");
        await session.send(body, 250);
        return { id: messageId };
      } finally {
        session.close();
      }
    },
  };
}
