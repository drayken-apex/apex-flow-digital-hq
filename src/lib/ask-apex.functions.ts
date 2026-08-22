import { createServerFn } from "@tanstack/react-start";
import { askApexHandler, validateAskApexInput } from "@/lib/ask-apex.server";

export const askApex = createServerFn({ method: "POST" })
  .inputValidator(validateAskApexInput)
  .handler(askApexHandler);
