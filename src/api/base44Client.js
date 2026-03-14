const maybeBase44 = typeof window !== 'undefined' ? window.base44 : undefined;

async function sendViaBase44(payload) {
  if (!maybeBase44?.integrations?.Core?.SendEmail) {
    return false;
  }
  await maybeBase44.integrations.Core.SendEmail(payload);
  return true;
}

export const base44 = {
  integrations: {
    Core: {
      SendEmail: sendViaBase44,
    },
  },
};
