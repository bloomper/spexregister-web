import { connection } from "next/server";
import { AboutPage } from "@bloomper/fgv-web-ui/shell/about-page";

/**
 * About Spexregister, with the address for feedback.
 */
export default async function Page() {
  await connection();

  return <AboutPage feedbackEmail={process.env.FEEDBACK_EMAIL ?? ""} />;
}
