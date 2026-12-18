"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.


import { useContext } from "react";
import { ConversationContext, type ConversationContextValue } from "./conversation-provider";

export function useConversation(): ConversationContextValue {
  const ctx = useContext(ConversationContext);
  if (!ctx) {
    throw new Error("useConversation() must be used within <ConversationProvider>");
  }
  return ctx;
}
