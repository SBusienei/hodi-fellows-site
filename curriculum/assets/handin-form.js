import { buildHandinMarkdown, handins, validateHandin } from "./handin.js";
import { createElement as el } from "./ui.js";

const draftKey = "hodi-fellows-cohort:steps:handin:v1";

function readDrafts(onStorageError) {
  try {
    const saved = JSON.parse(localStorage.getItem(draftKey) ?? "{}");
    if (!saved || typeof saved !== "object" || Array.isArray(saved))
      throw new Error("Invalid saved hand-in data");
    return saved;
  } catch {
    onStorageError(
      "Saved hand-in details could not be read. You can continue in this tab, but copy or download your work before closing it.",
    );
    return {};
  }
}

function saveDrafts(drafts, onStorageError) {
  try {
    localStorage.setItem(draftKey, JSON.stringify(drafts));
    return true;
  } catch {
    onStorageError(
      "Hand-in details could not be saved in this browser. Download your file before leaving this page.",
    );
    return false;
  }
}

export function renderHandin(week, { isReady, disabled, onReady }) {
  const config = handins[week];
  const storageError = el("p", "notice error hand-in-storage-error");
  storageError.hidden = true;
  storageError.setAttribute("role", "alert");
  const reportStorageError = (message) => {
    storageError.textContent = message;
    storageError.hidden = false;
  };
  const drafts = readDrafts(reportStorageError);
  const saved = drafts[String(week)] ?? {
    fields: {},
    checks: {},
    reflection: "",
  };
  const values = { ...saved.fields };
  const confirmations = { ...saved.checks };
  let reflectionValue = String(saved.reflection ?? "");

  const section = el("section", "card hand-in");
  section.id = "handin";
  section.setAttribute("aria-labelledby", "handin-title");
  section.append(storageError);
  const heading = el("h2", "", config.title);
  heading.id = "handin-title";
  const details = el("details", "hand-in-details");
  const summary = el("summary", "", "Show evidence form");
  const hasDraft =
    Object.values(values).some(Boolean) ||
    Object.values(confirmations).some(Boolean) ||
    reflectionValue.trim() !== "";
  details.open = hasDraft || location.hash === "#handin";
  details.addEventListener("toggle", () => {
    summary.textContent = details.open
      ? "Hide evidence form"
      : "Show evidence form";
  });
  summary.textContent = details.open
    ? "Hide evidence form"
    : "Show evidence form";
  section.append(heading, details);
  details.append(
    summary,
    el("p", "", config.intro),
    el(
      "p",
      "small",
      week === 2
        ? "Your draft stays in this browser. Download and share it as agreed with the organiser. Attach your certificate privately if requested."
        : "Your draft stays in this browser. The check looks for missing answers and link format; it doesn’t open links or submit homework. Download the file and share it as agreed with the organiser.",
    ),
  );

  const form = el("form", "hand-in-form");
  form.setAttribute("aria-labelledby", "handin-title");
  form.noValidate = true;
  const controls = new Map();
  for (const field of config.fields) {
    const wrapper = el("div", "hand-in-field");
    const id = `handin-${week}-${field.id}`;
    const label = el("label", "", field.label);
    label.htmlFor = id;
    const input = el("input");
    input.id = id;
    input.name = field.id;
    input.type = "text";
    if (field.type === "url") input.inputMode = "url";
    input.autocomplete = "off";
    input.maxLength = 2000;
    input.required = !field.optional;
    input.value = String(values[field.id] ?? "");
    input.disabled = disabled;
    wrapper.append(label, input);
    form.append(wrapper);
    controls.set(field.id, input);
  }

  const checkGroup = el("fieldset", "hand-in-checks");
  checkGroup.append(
    el("legend", "", "Confirm the work you actually completed"),
  );
  const checkInputs = [];
  config.checks.forEach((label, index) => {
    const row = el("label", "hand-in-check");
    const input = el("input");
    input.type = "checkbox";
    input.checked = confirmations[String(index)] === true;
    input.disabled = disabled;
    input.setAttribute("aria-label", label);
    row.append(input, document.createTextNode(label));
    checkGroup.append(row);
    checkInputs.push(input);
  });
  form.append(checkGroup);

  const reflectionLabel = el(
    "label",
    "",
    "What did you learn? (at least 30 characters)",
  );
  reflectionLabel.htmlFor = `handin-${week}-reflection`;
  const reflection = el("textarea");
  reflection.id = `handin-${week}-reflection`;
  reflection.rows = 4;
  reflection.maxLength = 2000;
  reflection.value = reflectionValue;
  reflection.disabled = disabled;
  form.append(reflectionLabel, reflection);

  const errors = el("ul", "hand-in-errors");
  errors.hidden = true;
  errors.setAttribute("role", "alert");
  const status = el("p", "hand-in-status");
  status.setAttribute("role", "status");
  const checkButton = el("button", "button primary", "Check my hand-in");
  checkButton.type = "submit";
  checkButton.disabled = disabled;
  const download = el("button", "button secondary", "Download .md hand-in");
  download.type = "button";
  download.hidden = !isReady;
  download.disabled = disabled;
  const clear = el("button", "button secondary", "Clear saved hand-in details");
  clear.type = "button";
  clear.disabled = disabled;

  function collect() {
    for (const [id, input] of controls) values[id] = input.value;
    checkInputs.forEach((input, index) => {
      confirmations[String(index)] = input.checked;
    });
    reflectionValue = reflection.value;
  }

  function persist() {
    collect();
    drafts[String(week)] = {
      fields: values,
      checks: confirmations,
      reflection: reflectionValue,
    };
    if (saveDrafts(drafts, reportStorageError)) storageError.hidden = true;
  }

  for (const input of [...controls.values(), ...checkInputs, reflection]) {
    input.addEventListener("input", changed);
    input.addEventListener("change", changed);
  }

  function changed() {
    persist();
    errors.hidden = true;
    status.textContent = "";
    if (isReady) {
      isReady = false;
      download.hidden = true;
      onReady(false);
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    collect();
    const messages = validateHandin(
      week,
      values,
      confirmations,
      reflectionValue,
    );
    errors.replaceChildren(...messages.map((message) => el("li", "", message)));
    errors.hidden = messages.length === 0;
    if (messages.length) {
      status.textContent = "Please fix the items listed above.";
      return;
    }
    persist();
    isReady = true;
    download.hidden = false;
    status.textContent =
      "Format checks passed. Download this file and submit it through the organiser's agreed channel.";
    onReady(true);
  });

  download.addEventListener("click", () => {
    collect();
    const markdown = buildHandinMarkdown(
      week,
      values,
      confirmations,
      reflectionValue,
      new Date().toISOString().slice(0, 10),
    );
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = el("a");
    anchor.href = url;
    anchor.download = `hodi-fellows-week-${week}-handin.md`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  clear.addEventListener("click", () => {
    delete drafts[String(week)];
    const cleared = saveDrafts(drafts, reportStorageError);
    for (const input of controls.values()) input.value = "";
    checkInputs.forEach((input) => {
      input.checked = false;
    });
    reflection.value = "";
    Object.keys(values).forEach((key) => delete values[key]);
    Object.keys(confirmations).forEach((key) => delete confirmations[key]);
    reflectionValue = "";
    errors.replaceChildren();
    errors.hidden = true;
    status.textContent = cleared
      ? "Saved hand-in details cleared from this browser."
      : "Details cleared for this visit only; browser storage denied the change.";
    if (isReady) {
      isReady = false;
      download.hidden = true;
      onReady(false);
    }
  });

  form.append(errors, status, checkButton, download, clear);
  details.append(form);
  return section;
}

export { draftKey, handins };
