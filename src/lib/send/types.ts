export interface SendRecipient {
  walletAddress: string;
  username: string | null;
  name: string | null;
  image: string | null;
  displayLabel: string;
}

export const SEND_CONFIRM_SECONDS = 10;
