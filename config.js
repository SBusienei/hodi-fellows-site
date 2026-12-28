// Public organiser settings only. Never put credentials or applicant data here.
export const config = Object.freeze({
  applicationUrl:
    "https://docs.google.com/forms/d/e/1FAIpQLSfc9vTWs2xDY6MB1-J24kPcio68D9DlrbY1y7SrByqChpjI9A/viewform",
  interestUrl: "",
  contactEmail: "hello@hodifellows.com",
  privacyController: "Hodi Fellows Company",
  privacyReady: false,
  cohortChannelUrl: "",
  liveSessionUrl: "",
  organiserUrl: "https://www.linkedin.com/in/sharleenbusienei/",
  practiceRepositoryUrl: "",
  applicationsOpen: false,
});

export const programme = Object.freeze({
  phases: [
    { number: 1, title: "Cohort 1: six-week programme", firstWeek: 1, lastWeek: 6 },
  ],
  reviewNotice:
    "After Cohort 1, we review what worked and improve what did not before planning the next cohort. Dates for any future cohort will be shared on LinkedIn.",
});
