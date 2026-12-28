declare namespace Cloudflare {
  interface Env {
    FIREBASE_WEB_API_KEY?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
    RESEND_API_KEY?: string;
    RESET_FROM_EMAIL?: string;
    STAYLINE_PUBLIC_ORIGIN?: string;
  }
}
