import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/join-qa-tmp")({
  server: { handlers: { GET: async ({ request }) => {
    const q = new URL(request.url).searchParams;
    const { requestCode, confirmCode } = await import("@/lib/join.server");
    const email = q.get("email") ?? "";
    if (q.get("step") === "request") return Response.json(await requestCode({ name: "QA Tester", email, audience: "Fan", phone: "", country: "Ghana", social: "" }, true, null));
    return Response.json(await confirmCode(email, q.get("code") ?? ""));
  } } },
});
