import type { AdminData } from "./shared";

export function SignupsPanel({ signups, total }: { signups: AdminData["signups"]; total: number }) {
  return (
    <div>
      <p className="text-muted-foreground">
        {total === 0 ? "Nobody has joined yet." : `${total} ${total === 1 ? "person has" : "people have"} joined through the Join page or a download.`}
        {total > signups.length && ` Showing the latest ${signups.length}.`}
      </p>
      {signups.length > 0 && (
        <div className="mt-8 overflow-x-auto border-t border-border">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs uppercase tracking-[0.15em] text-muted-foreground">
              <tr>{["Name", "Email", "Role", "Country", "Phone", "Social", "Human score", "Joined"].map((heading) => <th key={heading} className="py-3 pr-4 font-normal">{heading}</th>)}</tr>
            </thead>
            <tbody>
              {signups.map((person) => (
                <tr key={person.id} className="border-t border-border">
                  <td className="py-3 pr-4 text-foreground">{person.name}</td>
                  <td className="py-3 pr-4"><a href={`mailto:${person.email}`} className="text-primary hover:underline">{person.email}</a></td>
                  <td className="py-3 pr-4">{person.audience ?? "—"}</td>
                  <td className="py-3 pr-4">{person.country || "—"}</td>
                  <td className="py-3 pr-4">{person.phone || "—"}</td>
                  <td className="py-3 pr-4">{person.social || "—"}</td>
                  <td className="py-3 pr-4 tabular-nums">{person.captcha_score ?? "—"}</td>
                  <td className="py-3 pr-4 tabular-nums text-muted-foreground">{person.created_at.slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
