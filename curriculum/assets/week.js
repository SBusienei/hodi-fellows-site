import { icon } from "./icons.js";
import { createElement as el, createExternalLink } from "./ui.js";

const $ = (id) => document.getElementById(id);
const storageKey = "hodi-fellows-cohort:steps:ticks:v1";
const href = (number) => `week.html?w=${number}`;
const core = (step) => step.tasks.filter((task) => !task.kind);
let ticks = {};
let course;
let current;

function warnStorage(message) {
  $("storage-error").textContent = message;
  $("storage-error").hidden = false;
}
function readTicks() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
    if (
      !saved ||
      Array.isArray(saved) ||
      typeof saved !== "object" ||
      Object.entries(saved).some(
        ([key, value]) =>
          !/^[1-6]-[a-z0-9-]+$/.test(key) || typeof value !== "boolean",
      )
    ) {
      throw new Error("Invalid saved checklist");
    }
    ticks = saved;
    $("storage-error").hidden = true;
  } catch {
    warnStorage(
      "Saved ticks could not be read. You can use this checklist during this visit; keep your own notes before closing it.",
    );
  }
}
const count = (step) =>
  core(step).filter((task) => ticks[`${step.number}-${task.id}`]).length;
const firstUnfinished = () =>
  course.steps.find((step) => count(step) < core(step).length);

function link(text, url, className = "") {
  const anchor = el("a", className, text);
  anchor.href = url;
  return anchor;
}
function stepStatus(step) {
  const first = firstUnfinished();
  if (first && step.number > first.number) return "Read ahead";
  if (count(step) === core(step).length) return "Complete";
  return count(step) ? "In progress" : "Ready to start";
}
function updateProgress() {
  const first = firstUnfinished();
  const locked = first && current.number > first.number;
  const total = core(current).length;
  const done = count(current);
  $("progress-count").textContent = `${done} / ${total}`;
  $("progress-bar").max = total;
  $("progress-bar").value = done;
  $("progress-summary").textContent = locked
    ? `Reading ahead · Finish Week ${first.number} first.`
    : done < total
      ? ""
      : current.number === course.steps.length
        ? "All six weeks complete on this browser."
        : `Week ${current.number + 1} unlocked.`;
  document.querySelectorAll(".tick").forEach((tick) => {
    const completed = ticks[tick.dataset.key] === true;
    tick.disabled = Boolean(locked);
    tick.setAttribute("aria-pressed", String(completed));
    tick.closest(".task").dataset.complete = String(completed);
  });
  if (current.number < course.steps.length) {
    const next = course.steps[current.number];
    $("next").textContent =
      `${done === total && !locked ? "Continue" : "Preview"}: Week ${next.number}, ${next.title}`;
  }
}

function saveTicks() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(ticks));
    $("storage-error").hidden = true;
  } catch {
    warnStorage(
      "Progress could not be saved in this browser. It still works in this tab, but may be lost on reload.",
    );
  }
}

function resourceItem([label, url]) {
  const item = el("li");
  item.append(
    /^week\.html(?:\?w=[1-6]#[a-z0-9-]+)?$/.test(url)
      ? link(label, url)
      : createExternalLink(label, url),
  );
  return item;
}

function renderTask(task, initiallyOpen) {
  const article = el("article", "task");
  article.id = task.id;
  const header = el("div", "task-head");
  if (!task.kind) {
    const tick = el("button", "tick");
    tick.type = "button";
    tick.dataset.key = `${current.number}-${task.id}`;
    tick.setAttribute("aria-label", `Complete: ${task.title}`);
    tick.innerHTML = icon("check");
    tick.addEventListener("click", () => {
      ticks[tick.dataset.key] = !ticks[tick.dataset.key];
      updateProgress();
      saveTicks();
    });
    header.append(tick);
  }
  const toggle = el("button", "task-toggle");
  toggle.type = "button";
  toggle.id = `toggle-${task.id}`;
  toggle.setAttribute("aria-controls", `panel-${task.id}`);
  toggle.setAttribute("aria-expanded", String(initiallyOpen));
  const arrow = el("span", "chevron");
  arrow.innerHTML = icon("chevron");
  toggle.append(el("span", "task-title", task.title));
  if (task.time) toggle.append(el("span", "task-time", task.time));
  toggle.append(arrow);
  header.append(toggle);
  const body = el("div", "task-body");
  body.id = `panel-${task.id}`;
  body.setAttribute("role", "region");
  body.setAttribute("aria-labelledby", toggle.id);
  body.hidden = !initiallyOpen;
  article.dataset.open = String(initiallyOpen);
  toggle.addEventListener("click", () => {
    const opening = body.hidden;
    for (const open of document.querySelectorAll('.task[data-open="true"]')) {
      open.querySelector(".task-toggle").setAttribute("aria-expanded", "false");
      open.querySelector(".task-body").hidden = true;
      open.dataset.open = "false";
    }
    toggle.setAttribute("aria-expanded", String(opening));
    article.dataset.open = String(opening);
    body.hidden = !opening;
  });
  const resources = el("ul", "resource-links");
  const stepUrls = new Set(
    (task.tryIt ?? []).flatMap(({ read = [], use = [] }) =>
      [...read, ...use].map(([, url]) => url),
    ),
  );
  for (const resource of task.links)
    if (!stepUrls.has(resource[1])) resources.append(resourceItem(resource));
  if (task.cohortLink) {
    const { label, url } = course.cohortLinks[task.cohortLink];
    if (!url)
      resources.append(
        el(
          "li",
          "unavailable",
          `${label}: not configured yet. Ask the organiser for the link.`,
        ),
      );
    else if (!stepUrls.has(url)) resources.append(resourceItem([label, url]));
  }
  const steps = el("ol", "steps");
  for (const [index, [title, detail]] of task.steps.entries()) {
    const item = el("li", "step");
    item.append(el("strong", "", title));
    const exercise = task.tryIt?.[index];
    if (exercise) item.append(el("p", "step-detail", detail));
    const tryIt = el("div", "try-it");
    tryIt.append(el("strong", "", "Try it"));
    tryIt.append(el("p", "", exercise?.do ?? detail));
    if (exercise?.read?.length) {
      const reading = el("ul", "step-links");
      reading.append(...exercise.read.map(resourceItem));
      item.append(reading);
    }
    if (exercise?.use?.length) {
      const tools = el("ul", "step-links");
      tools.append(...exercise.use.map(resourceItem));
      tryIt.append(tools);
    }
    item.append(tryIt);
    steps.append(item);
  }
  body.append(el("p", "why", task.why));
  if (!task.tryIt && resources.childElementCount) body.append(resources);
  body.append(steps);
  if (task.code) {
    const pre = el("pre");
    pre.tabIndex = 0;
    pre.setAttribute("aria-label", task.codeTitle);
    pre.append(el("code", "", task.code));
    body.append(el("p", "code-title", task.codeTitle), pre);
  }
  if (task.tryIt && resources.childElementCount)
    body.append(el("h3", "", "Reference"), resources);
  if (task.doneWhen) {
    const evidence = el("p", "done-when");
    evidence.append(
      el("strong", "", "Done when"),
      document.createTextNode(task.doneWhen),
    );
    body.append(evidence);
  }
  article.append(header, body);
  return article;
}

function renderWeekOneIntro() {
  const section = el("section", "card story-card");
  section.setAttribute("aria-labelledby", "story-title");
  const heading = el("h2", "", "Week 1 in a few minutes");
  heading.id = "story-title";
  section.append(
    el("p", "eyebrow", "Amani walks through one contribution"),
    heading,
    el(
      "p",
      "",
      "From the shared guide to your own pull request and a useful peer review.",
    ),
  );
  /* Hidden for now: the walkthrough video has no sound. Remove this comment
     wrapper to bring it back.
  const video = el("video", "week-video");
  video.controls = true;
  video.preload = "none";
  video.playsInline = true;
  video.setAttribute(
    "aria-label",
    "Silent captioned walkthrough: one Hodi Fellows profile contribution, from shared guide to peer review.",
  );
  video.poster = "assets/amani.svg";
  const source = el("source");
  source.src = "assets/week-1-walkthrough.webm";
  source.type = "video/webm";
  video.append(source);
  section.append(
    video,
    el("p", "small", "Silent walkthrough · captions included. "),
  );
  const videoTranscriptLink = el("a", "", "Read the video transcript");
  videoTranscriptLink.href = "assets/week-1-walkthrough-transcript.md";
  const videoNote = section.lastElementChild;
  videoNote.append(
    videoTranscriptLink,
    document.createTextNode(" · "),
    link("Download captions", "assets/week-1-walkthrough.vtt"),
    document.createTextNode(" · "),
    link("Download the video", "assets/week-1-walkthrough.webm"),
  );
  */

  const interactiveHeading = el("h3", "", "See the issue example");
  section.append(interactiveHeading);
  const layout = el("div", "story-layout");
  const avatar = el("img", "story-avatar");
  avatar.src = "assets/amani.svg";
  avatar.alt = "";

  const story = el("div", "story-content");
  const scenes = [
    {
      label: "My issue",
      title: "One guide for everyone, one issue for me",
      text: "Issue #2 is the instruction sheet for the whole cohort. I read it, then open a new issue called “Add my profile”. GitHub gives mine a number. Let’s say it’s #14: that’s my task, not everyone’s guide.",
    },
    {
      label: "My branch",
      title: "Try the change on my own copy",
      text: "I fork the fellows project and clone my fork. On a new branch I fill in the profile template, build the page and open my card. When it looks right, I push my branch to GitHub.",
    },
    {
      label: "Review",
      title: "Ask to add my change",
      text: "I open a pull request (PR) from my branch to the fellows project’s main branch. In this example I write “Closes #14” in the description. When the PR is merged, GitHub closes my issue. Issue #2 stays open for the next fellow. Your PR should use your own issue number.",
    },
  ];
  const controls = el("div", "story-controls");
  const transcript = el("div", "story-transcript");
  transcript.setAttribute("aria-live", "polite");
  const title = el("h3", "");
  const text = el("p", "");
  transcript.append(title, text);
  scenes.forEach((scene, index) => {
    const button = el("button", "story-scene", scene.label);
    button.type = "button";
    button.setAttribute("aria-pressed", String(index === 0));
    button.addEventListener("click", () => {
      controls.querySelectorAll("button").forEach((item) => {
        item.setAttribute("aria-pressed", String(item === button));
      });
      title.textContent = scene.title;
      text.textContent = scene.text;
    });
    controls.append(button);
  });
  title.textContent = scenes[0].title;
  text.textContent = scenes[0].text;
  story.append(controls, transcript);
  layout.append(avatar, story);
  section.append(layout);
  return section;
}

function projectList() {
  const section = el("section", "project-list");
  section.id = "projects";
  section.append(el("h2", "", "Where to find an outside issue"));
  if (course.projectsIntro) section.append(el("p", "", course.projectsIntro));
  const list = el("ul", "project-cards");
  for (const project of course.projects) {
    const item = el("li", "card project-card");
    const links = el("p", "project-links");
    for (const [label, url] of [
      ["Beginner issues", project.issues],
      ["Contributing guide", project.guide],
    ]) {
      const anchor = createExternalLink(label, url);
      anchor.setAttribute("aria-label", `${project.name}: ${label}`);
      links.append(anchor);
    }
    item.append(
      el("h3", "", project.name),
      el("p", "project-what", `${project.what} · ${project.stack}`),
      el("p", "", project.note),
    );
    if (project.starters?.length) {
      item.append(el("p", "project-starters-label", "Issues to look at"));
      const starters = el("ul", "project-starters");
      for (const [label, url] of project.starters) {
        const li = el("li");
        li.append(createExternalLink(label, url));
        starters.append(li);
      }
      item.append(starters);
    }
    item.append(links);
    list.append(item);
  }
  section.append(list);
  return section;
}
function warmupCard() {
  const { title, intro, items } = course.warmup;
  const section = el("section", "card warmup-card");
  section.id = "week-0";
  section.append(el("span", "eyebrow", "Before Week 1 · Optional"));
  section.append(el("h2", "", title), el("p", "", intro));
  const list = el("ul", "warmup-list");
  for (const [name, detail, url] of items) {
    const item = el("li");
    item.append(url ? createExternalLink(name, url) : el("strong", "", name));
    item.append(el("span", "", ` ${detail}`));
    list.append(item);
  }
  section.append(list);
  return section;
}
function fridayCheckin() {
  const section = el("section", "card friday-card");
  section.id = "friday";
  section.append(el("h2", "", "Friday check-in"));
  section.append(el("p", "", course.fridayNote));
  const { label, url } = course.cohortLinks.checkin;
  section.append(
    url
      ? createExternalLink(label, url)
      : el("p", "unavailable", `${label}: ask the organiser for the link.`),
  );
  return section;
}
function overview() {
  $("step-label").textContent = "Fellows curriculum";
  $("step-title").textContent = "Your learning path";
  $("step-goal").textContent =
    "Six weeks, from your first pull request to a five-minute group demo. You work on your own in Weeks 1 and 2, then in a group from Week 3.";
  document.title = "Curriculum | Hodi Fellows";
  const cards = el("ol", "roadmap-grid");
  for (const step of course.steps) {
    const item = el("li");
    const card = link("", href(step.number), "card roadmap-card");
    card.append(
      el("span", "eyebrow", `Week ${step.number} · ${stepStatus(step)}`),
      el("h2", "", step.title),
      el("p", "", step.goal),
    );
    item.append(card);
    cards.append(item);
  }
  $("roadmap").replaceChildren();
  if (course.warmup) $("roadmap").append(warmupCard());
  $("roadmap").append(cards);
  if (course.completion)
    $("roadmap").append(el("p", "notice", course.completion));
  $("roadmap").hidden = false;
}
function detail() {
  const { number, title, goal, tasks } = current;
  document.title = `Week ${number}: ${title} | Hodi Fellows`;
  $("step-label").textContent = `Week ${number} of ${course.steps.length}`;
  $("step-title").textContent = title;
  $("step-goal").textContent = goal;
  const initial =
    tasks.find((task) => `#${task.id}` === location.hash) ?? tasks[0];
  for (const [kind, heading] of [
    [undefined, "Core work"],
    ["optional", "Your choice"],
  ]) {
    const group = tasks.filter((task) => task.kind === kind);
    if (!group.length) continue;
    const section = el("section");
    section.append(el("h2", "", heading));
    for (const task of group)
      section.append(renderTask(task, task === initial));
    $("guides").append(section);
  }
  if (current.showProjects && course.projects?.length)
    $("guides").append(projectList());
  if (current.shareNote)
    $("guides").append(el("p", "notice", current.shareNote));
  if (course.workRule)
    $("guides").append(el("p", "work-rule", course.workRule));
  if (course.fridayNote) $("guides").append(fridayCheckin());
  $("progress").hidden = false;
  $("week-intro").hidden = number !== 1;
  $("week-intro").replaceChildren();
  if (number === 1) $("week-intro").append(renderWeekOneIntro());
  if (number > 1) {
    $("previous").hidden = false;
    $("previous").href = href(number - 1);
    $("previous").textContent =
      `Previous: Week ${number - 1}, ${course.steps[number - 2].title}`;
  }
  if (number < course.steps.length) {
    $("next").hidden = false;
    $("next").href = href(number + 1);
  }
  updateProgress();
}
function render(focus = false) {
  for (const id of [
    "roadmap",
    "progress",
    "previous",
    "next",
    "week-intro",
    "load-error",
  ])
    $(id).hidden = true;
  $("guides").replaceChildren();
  $("week-intro").replaceChildren();
  const params = new URLSearchParams(location.search);
  const number = params.get("w") ?? params.get("step");
  $("overview-link").hidden = number === null;
  current = course.steps.find((step) => String(step.number) === number);
  if (number === null) overview();
  else if (current) detail();
  else {
    $("step-title").textContent = "Week not found";
    $("step-label").textContent = "Fellows curriculum";
    $("step-goal").textContent = "";
    document.title = "Week not found | Hodi Fellows";
    $("load-error").textContent =
      "Choose a week from 1 to 6 using Back to overview.";
    $("load-error").hidden = false;
  }
  const target =
    location.hash && document.getElementById(location.hash.slice(1));
  if (target) target.scrollIntoView();
  else if (focus) {
    $("step-title").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}
async function init() {
  document.querySelector("[data-icon=door]").innerHTML = icon("door");
  readTicks();
  const response = await fetch("data/curriculum.json");
  if (!response.ok)
    throw new Error(`Course data could not load (HTTP ${response.status}).`);
  course = await response.json();
  render();
  // Keep visit-only progress usable across steps when browser storage is blocked.
  document.addEventListener("click", (event) => {
    const anchor = event.target.closest("a");
    if (
      !anchor ||
      anchor.target ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const url = new URL(anchor.href);
    if (
      url.origin !== location.origin ||
      url.pathname !== location.pathname ||
      anchor.getAttribute("href").startsWith("#")
    )
      return;
    event.preventDefault();
    history.pushState(null, "", url);
    render(true);
  });
  window.addEventListener("popstate", () => render(true));
  window.addEventListener("storage", (event) => {
    if (event.key !== storageKey && event.key !== null) return;
    readTicks();
    if (current) updateProgress();
    else if (!$("roadmap").hidden) overview();
  });
}
init().catch((error) => {
  $("step-title").textContent = "The curriculum could not be loaded";
  $("load-error").textContent =
    `${error.message} Reload this page to try again.`;
  $("load-error").hidden = false;
  console.error("Hodi course load failed:", error);
});
