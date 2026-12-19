export const handins = {
  2: {
    title: "Week 2 evidence",
    intro:
      "Your detailed explanation of the fix belongs in the PR description. Link that PR here; do not paste a second copy of the write-up.",
    fields: [
      { id: "portfolio", label: "Live work page URL", type: "url" },
      {
        id: "pullRequest",
        label: "Fellows pull request URL (open or merged)",
        type: "url",
      },
    ],
    checks: [
      "My work page opens in a signed-out browser.",
      "My pull request includes a test and my detailed write-up.",
      "I can explain every line I submitted.",
    ],
  },
  3: {
    title: "Week 3 evidence",
    intro:
      "Exam week: link the reviews you gave and your reply to feedback on your Week 2 pull request.",
    fields: [
      { id: "reviewOne", label: "First submitted review URL", type: "url" },
      { id: "reviewTwo", label: "Second submitted review URL", type: "url" },
      {
        id: "feedback",
        label: "Your response in a review thread URL",
        type: "url",
      },
    ],
    checks: [
      "My reviews describe a case I actually tried.",
      "I replied to real feedback with evidence.",
      "I sent the mid-programme check-in.",
    ],
  },
  4: {
    title: "Week 4 evidence",
    intro:
      "Exam week: link the outside issue you claimed for Week 5. The Datacom certificate can be finished any time before Week 6.",
    fields: [
      { id: "outsideIssue", label: "Outside project issue URL", type: "url" },
      {
        id: "certificate",
        label: "Forage certificate URL (if publicly shareable)",
        type: "url",
        optional: true,
      },
    ],
    checks: [
      "I followed the project's rules for claiming the issue.",
      "I checked the project's contribution guide and any rules about tools.",
      "I have saved my certificate PDF privately if I did not provide a public certificate URL.",
    ],
  },
  5: {
    title: "Week 5 evidence",
    intro:
      "Show the outside project separately from the fellows-page update. An outside PR does not need to be merged.",
    fields: [
      {
        id: "outsidePullRequest",
        label: "Outside project pull request URL",
        type: "url",
      },
      {
        id: "fellowsPullRequest",
        label: "Fellows-page update pull request URL",
        type: "url",
      },
    ],
    checks: [
      "I ran the outside project locally and followed its contribution rules.",
      "The outside PR targets the original project, not only my fork.",
      "I recorded the current outside PR status honestly.",
    ],
  },
  6: {
    title: "Week 6 evidence",
    intro:
      "Share public links only if you are comfortable. The private survey link is supplied by the organiser, not this static page.",
    fields: [
      { id: "story", label: "Published Medium story URL", type: "url" },
      { id: "portfolio", label: "Updated work page URL", type: "url" },
      { id: "group", label: "Group name or number", type: "text" },
      { id: "linkedin", label: "Published LinkedIn post URL", type: "url" },
    ],
    checks: [
      "My story links the real project, issue and PR, and does not call an open PR merged.",
      "My group delivered its five-minute demo.",
      "I submitted the private feedback survey to the organiser.",
      "My post describes the real PR status.",
    ],
  },
};

export function validateHandin(week, fields, checks, reflection) {
  const config = handins[week];
  if (!config) return ["This week has no hand-in configuration."];
  const errors = [];
  for (const field of config.fields) {
    const value = String(fields[field.id] ?? "").trim();
    if (!value && field.optional) continue;
    if (!value) {
      errors.push(`${field.label} is required.`);
      continue;
    }
    if (field.type === "url") {
      try {
        const url = new URL(value);
        if (url.protocol !== "https:" || url.username || url.password)
          throw new Error("invalid URL");
      } catch {
        errors.push(`${field.label} must be a complete HTTPS link.`);
      }
    }
  }
  config.checks.forEach((label, index) => {
    if (!checks[index]) errors.push(`Confirm: ${label}`);
  });
  if (String(reflection ?? "").trim().length < 30)
    errors.push("Write at least 30 characters about what you learned.");
  return errors;
}

export function buildHandinMarkdown(week, fields, checks, reflection, date) {
  const config = handins[week];
  const lines = [`# ${config.title}`, "", `Date: ${date}`, "", "## Evidence"];
  for (const field of config.fields) {
    const value = String(fields[field.id] ?? "").trim();
    if (value) lines.push(`- **${field.label}:** ${value}`);
  }
  lines.push("", "## Confirmations");
  config.checks.forEach((label, index) => {
    lines.push(`- [${checks[index] ? "x" : " "}] ${label}`);
  });
  lines.push("", "## Reflection", "", String(reflection).trim(), "");
  lines.push(
    "> This file was generated in your browser. Its format check did not open links, verify work, or grade the evidence.",
    "",
  );
  return lines.join("\n");
}
