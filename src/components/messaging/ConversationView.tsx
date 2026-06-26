import { useEffect, useMemo, useRef, useState } from "react";
import { Send, Lock, Search, Plus, MessageSquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  CONVERSATION_TYPES, CONVERSATION_TYPE_LABEL, CONVERSATION_TYPE_TONE,
  type ConversationType, formatWhen,
} from "@/lib/messaging-constants";

type Conversation = Database["public"]["Tables"]["conversations"]["Row"];
type Message = Database["public"]["Tables"]["messages"]["Row"];

type Props = {
  scope: "admin" | "portal" | "employee";
};

export function ConversationView({ scope }: Props) {
  const [convos, setConvos] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [filter, setFilter] = useState<ConversationType | "all">("all");
  const [q, setQ] = useState("");
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const [userId, setUserId] = useState<string>("");
  const [isStaff, setIsStaff] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newSubject, setNewSubject] = useState("");
  const [newType, setNewType] = useState<ConversationType>("general");
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id ?? "";
      setUserId(uid);
      if (uid) {
        const { data: adm } = await supabase.rpc("has_role", { _user_id: uid, _role: "admin" });
        const { data: emp } = await supabase.rpc("has_role", { _user_id: uid, _role: "employee" });
        setIsStaff(!!adm || !!emp);
      }
    })();
  }, []);

  const loadConvos = async () => {
    const { data } = await supabase
      .from("conversations")
      .select("*")
      .order("last_message_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(200);
    setConvos((data ?? []) as Conversation[]);
  };
  useEffect(() => { loadConvos(); }, []);

  const loadMessages = async (cid: string) => {
    const { data } = await supabase
      .from("messages").select("*").eq("conversation_id", cid)
      .order("created_at", { ascending: true });
    setMessages((data ?? []) as Message[]);
    // mark read
    if (userId) {
      await supabase.from("conversation_participants")
        .update({ last_read_at: new Date().toISOString() })
        .eq("conversation_id", cid).eq("user_id", userId);
    }
    queueMicrotask(() => scrollerRef.current?.scrollTo({ top: 999999 }));
  };
  useEffect(() => { if (activeId) loadMessages(activeId); /* eslint-disable-next-line */ }, [activeId, userId]);

  // realtime
  useEffect(() => {
    if (!activeId) return;
    const ch = supabase.channel(`messages:${activeId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${activeId}` },
        (payload) => {
          setMessages((m) => [...m, payload.new as Message]);
          queueMicrotask(() => scrollerRef.current?.scrollTo({ top: 999999 }));
        })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [activeId]);

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return convos.filter((c) => {
      if (filter !== "all" && c.conversation_type !== filter) return false;
      if (ql && !(c.subject ?? "").toLowerCase().includes(ql)) return false;
      return true;
    });
  }, [convos, filter, q]);

  const send = async () => {
    if (!activeId || !body.trim() || !userId) return;
    const { error } = await supabase.from("messages").insert({
      conversation_id: activeId, sender_id: userId, body: body.trim(),
      internal_only: isStaff ? internal : false,
    });
    if (!error) { setBody(""); setInternal(false); loadConvos(); }
    else alert(error.message);
  };

  const createConvo = async () => {
    if (!newSubject.trim() || !userId) return;
    const { data, error } = await supabase.from("conversations").insert({
      conversation_type: newType, subject: newSubject.trim(), created_by: userId,
    }).select("id").single();
    if (error) { alert(error.message); return; }
    // add self as participant
    await supabase.from("conversation_participants").insert({
      conversation_id: data.id, user_id: userId,
      role: scope === "admin" ? "admin" : scope === "employee" ? "employee" : "organization",
    });
    setCreating(false); setNewSubject("");
    await loadConvos();
    setActiveId(data.id);
  };

  const active = convos.find((c) => c.id === activeId) ?? null;

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <aside className="rounded-2xl surface-card p-4 flex flex-col gap-3 max-h-[78vh]">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-silver-dim" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search conversations"
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] pl-8 pr-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" />
          </div>
          <button onClick={() => setCreating((v) => !v)} className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-[#08111c]">
            <Plus className="h-3.5 w-3.5" /> New
          </button>
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value as ConversationType | "all")}
          className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright">
          <option value="all" className="bg-[#0b0f14]">All types</option>
          {CONVERSATION_TYPES.map((t) => <option key={t} value={t} className="bg-[#0b0f14]">{CONVERSATION_TYPE_LABEL[t]}</option>)}
        </select>

        {creating && (
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 space-y-2">
            <input value={newSubject} onChange={(e) => setNewSubject(e.target.value)} placeholder="Subject"
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright" />
            <select value={newType} onChange={(e) => setNewType(e.target.value as ConversationType)}
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright">
              {CONVERSATION_TYPES.map((t) => <option key={t} value={t} className="bg-[#0b0f14]">{CONVERSATION_TYPE_LABEL[t]}</option>)}
            </select>
            <button onClick={createConvo} className="w-full rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-[#08111c]">Create</button>
          </div>
        )}

        <ul className="flex-1 overflow-y-auto space-y-1">
          {filtered.map((c) => (
            <li key={c.id}>
              <button onClick={() => setActiveId(c.id)}
                className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${
                  activeId === c.id ? "border-primary/50 bg-primary/10" : "border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.04]"
                }`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm text-silver-bright">{c.subject ?? "Untitled"}</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${CONVERSATION_TYPE_TONE[c.conversation_type]}`}>
                    {CONVERSATION_TYPE_LABEL[c.conversation_type]}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-silver-dim">{formatWhen(c.last_message_at ?? c.created_at)}</div>
              </button>
            </li>
          ))}
          {filtered.length === 0 && <li className="text-sm text-silver-dim p-3">No conversations.</li>}
        </ul>
      </aside>

      <section className="rounded-2xl surface-card flex flex-col max-h-[78vh] min-h-[60vh]">
        {!active ? (
          <div className="flex flex-1 items-center justify-center text-silver-dim text-sm">
            <div className="text-center">
              <MessageSquare className="mx-auto h-6 w-6 mb-2 opacity-50" />
              Select a conversation to begin.
            </div>
          </div>
        ) : (
          <>
            <header className="border-b border-white/[0.06] px-5 py-4 flex items-center justify-between">
              <div>
                <div className="font-display text-lg text-silver-bright">{active.subject ?? "Untitled"}</div>
                <div className="mt-0.5 text-xs text-silver-dim">{CONVERSATION_TYPE_LABEL[active.conversation_type]} · started {formatWhen(active.created_at)}</div>
              </div>
            </header>
            <div ref={scrollerRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {messages.map((m) => (
                <div key={m.id} className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                  m.sender_id === userId ? "ml-auto bg-primary/15 text-silver-bright" :
                  m.internal_only ? "bg-amber-500/10 text-silver-bright border border-amber-500/30" :
                  "bg-white/[0.04] text-silver-bright"
                }`}>
                  {m.internal_only && (
                    <div className="mb-1 inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-amber-300">
                      <Lock className="h-3 w-3" /> Internal only
                    </div>
                  )}
                  <div className="whitespace-pre-wrap text-sm">{m.body}</div>
                  <div className="mt-1 text-[10px] text-silver-dim">{formatWhen(m.created_at)}{m.edited_at ? " · edited" : ""}</div>
                </div>
              ))}
              {messages.length === 0 && <div className="text-sm text-silver-dim">No messages yet.</div>}
            </div>
            <footer className="border-t border-white/[0.06] px-4 py-3 space-y-2">
              {isStaff && (
                <label className="inline-flex items-center gap-2 text-xs text-silver-dim">
                  <input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} className="accent-primary" />
                  Internal only (not visible to organization)
                </label>
              )}
              <div className="flex items-end gap-2">
                <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={2}
                  placeholder="Write a message…"
                  onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(); }}
                  className="flex-1 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" />
                <button onClick={send} disabled={!body.trim()} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] disabled:opacity-50">
                  <Send className="h-4 w-4" /> Send
                </button>
              </div>
            </footer>
          </>
        )}
      </section>
    </div>
  );
}
