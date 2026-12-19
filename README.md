# Hodi Fellows public website

https://hodifellows.com/

This repository contains generated public website output only. Curriculum, organiser documents and source history remain in a separate private repository. Application responses are never stored here. 

The Pages workflow publishes only the public HTML pages, `config.js`, and `assets/` from `main`. It also publishes `curriculum/`, the built, unlisted curriculum (noindex, not linked from any page) served at hodifellows.com/curriculum/. That folder is generated output from the private cohort repo's `npm run build` (`dist/curriculum/`); replace it from a verified build, never add curriculum source, and never put private details in it, since anyone with the address can open it. Member sign-in is planned for later.
