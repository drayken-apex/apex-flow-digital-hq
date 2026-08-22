import { createServerFn } from "@tanstack/react-start";
import {
  askApexHandler,
  askApexPrimerHandler,
  validateAskApexInput,
  validateAskApexPrimerInput,
} from "@/lib/ask-apex.server";

export const askApex = createServerFn({ method: "POST" })
  .inputValidator(validateAskApexInput)
  .handler(askApexHandler);

export const askApexPrimer = createServerFn({ method: "POST" })
  .inputValidator(validateAskApexPrimerInput)
  .handler(askApexPrimerHandler);
