# D23 Studio v0.1

Use **Edit content ↗** in the footer or open [Pages CMS](https://app.pagescms.org/). You can do everyday editing in a browser. Keep the public interface in English and preserve the original language of authored work.

**Anything saved to this public repository is public, including drafts, earlier versions and media.** Uploaded files can also be available on the website by direct link before you publish an article. Keep confidential work offline. Only upload material you have permission to publish.

## Connect once

1. Wait until Studio has been merged into the website’s main branch. Sign in to Pages CMS with a GitHub account that can write to [d23-lab/ecosystem](https://github.com/d23-lab/ecosystem).
2. Install the Pages CMS GitHub App for the **d23-lab** organisation. Choose **Only select repositories** and grant access to **ecosystem**. If GitHub asks for approval, an organisation owner must approve the installation.
3. Search for **d23-lab/ecosystem** in Pages CMS, open it and select **main**. Check for Website, Publications and the four media libraries. The editing forms are already configured. If they are missing, check the repository and branch before saving anything.
4. For a first check, create a harmless test publication with Draft on. Save, reopen it and confirm the draft switch is still on. After deployment, check that it is absent from the homepage and Archive. Remove the test when finished.

See the [Pages CMS quick start](https://pagescms.org/docs/quick-start/) and [guide to saving changes](https://pagescms.org/docs/how-it-works/).

## Edit the website

Under **Website**, open a form, change the relevant fields and save. These changes go live after a successful deployment. There is no draft switch for website settings.

| Form | Editable content |
| --- | --- |
| General settings | Site name, short wordmark, tagline, home and skip links, navigation descriptions, index and entry labels, count label, empty message, sample badge and disclaimer, PDF link label |
| Homepage | Headline, introduction, Library and Press links and descriptions, recent headings, empty states and archive link label |
| Navigation | Names and order of the five menu links (Writing, Workshop, Library, Tools, Archive). Drag rows to reorder and keep each page exactly once. |
| About | Page label, two heading lines, introduction and formatted body including headings and links |
| Footer | Closing text and labels for source code, About and Studio |
| Section descriptions | Heading and summary for each of the five sections, also used in page metadata |
| Tools introduction | Development heading, tool descriptions, Press and Library buttons and roadmap label |
| SEO settings | Homepage, About and missing page browser titles, shared fallback description. The site name follows each title. |
| Missing page | Error label, heading, explanation and return button |

## Publish or withdraw an entry

1. Under **Publications**, choose **Writing**, **Workshop**, **Experiments**, **Archive** or **Tools**. Open an existing entry or create one. Choose the section carefully as it forms part of new web addresses. The public Archive lists every published section. Its editing folder holds only Archive records.
2. Enter a distinctive title, short summary and publication date. The title and summary also supply search metadata. Write in the formatted text editor. Add a category and individual tags if useful. Keep **Show sample disclaimer** on for illustrative examples.
3. Add media if needed. Home shows the three newest non-sample publications per list, combining Workshop with Experiments and listing Writing separately. The legacy featured field is preserved but does not affect order. Samples remain in section views and Archive. Keep Experiments files in their original directory. About, GitHub and Pages CMS are in the footer.
4. Save with **Draft** on to keep the entry off the generated pages. To publish, switch **Draft** off and save. A future date does not schedule publication. To withdraw, switch **Draft** back on and save. Remove links from other pages to withdrawn work in advance.
5. Check the deployed page, its images and links. Editing the title of an existing entry keeps its address. If a new title conflicts with another created the same day, choose a distinct title.

The five original samples are **An open notebook**, **Workshop notes**, **Experiment log**, **A collection record** and **Tools for making**. Edit them in their respective sections. When replacing an example with your own work, turn off its sample disclaimer.

## Add or replace media

Use the image or file picker to select an existing file or upload a new one. Use short filenames with letters, numbers and hyphens, such as garden-study.jpg. Keep files at the top level of the relevant library.

- **Photographs** supplies images inserted into the About or publication text. Fill in the alternative text when inserting.
- **Cover images** appear before publication text. **Illustrations** appear after it. Enter alternative text describing the image’s meaning and optionally a visible caption or credit.
- **Publication attachments** supplies a PDF download. Use an accessible PDF.

Images may be JPG, JPEG, PNG, GIF, WebP or AVIF. To replace a file, upload the replacement under a new name, select it, save and verify the live result. Keep the old file until every reference has been changed. Missing files and missing image descriptions can prevent publication.

## Check deployment and recover changes

Saves commit to the selected GitHub branch. Changes on **main** trigger [Deploy Archive to Pages](https://github.com/d23-lab/ecosystem/actions/workflows/pages.yml). GitHub checks the content, builds Archive and Press, verifies links and deploys to [d23-lab.es](https://d23-lab.es/). Other branches require a merge into main. If branch rules require a review, follow the repository’s pull request process. A failed build leaves the last successful deployment online. Check the failed step, correct the affected field or file in Studio and save again.

To recover an earlier version, open [GitHub history](https://github.com/d23-lab/ecosystem/commits/main/), find the last good change and use **Browse files** at that revision. Website forms live under **apps/archive/src/site**, entries under **apps/archive/src/content/entries** and files under **apps/archive/public/media**. Read the previous text or download the previous image. Reopen the current form in Studio, restore the affected fields or upload the recovered file, then save. For a deleted article whose original address must be recovered, ask the repository maintainer to restore the file at its old path.

## Outside Studio

Layout, colours, typography, decorative geometry, favicon, section routes and numbering, fixed service destinations, application code, permissions and deployment remain with the maintainer. The Studio link opens Pages CMS. It grants no editing rights by itself. There is no feed, search index or scheduled publishing service in this release.

## Documentary photograph

Each publication can include one optional owner-supplied photograph after its text, before the illustration. Select it from Photographs and supply meaningful alternative text. Caption, photographer or rights credit, catalogue identifier and public metadata are optional. Use metadata for a date, medium or process when known. Omit unknown details. Enter the complete credit as it should appear. Original colours are preserved.

Remove private EXIF and location data before uploading. The site does not read or strip embedded metadata. Upload only cleared public files, even for draft entries. Leave the image field empty to omit the entire figure.

## Owner acceptance for Quiet Radicalism v1.1

1. Once the release branch is on GitHub, create a temporary branch called studio-acceptance from that revision. For a post-release check use the merged main revision as the starting point. Use **Edit content ↗**, authenticate with GitHub and complete the repository access steps above. Select **studio-acceptance** in Pages CMS before any save. Stop if that branch is unavailable.
2. Open Homepage, record the introduction and add a recognisable test phrase. Save and reopen. Check GitHub shows the change in apps/archive/src/site/homepage.json on the test branch only. Leave General settings → wordmark as D23 to retain The Anomaly.
3. In Publications → Writing create a uniquely titled sample. Supply summary, date and body. Enable Draft and the legacy Featured switch. Choose a cleared public photograph from Photographs. Fill in alt text, caption, credit, catalogue identifier and public metadata. Save and reopen. Confirm all six photograph fields and both switches survived.
4. In a clean checkout of the test branch run `pnpm install --frozen-lockfile`, `pnpm test`, `D23_PAGES=true pnpm build` and `pnpm --filter @d23/archive preview`. Confirm the edited introduction, header, Orbit and footer link. Check the sample is absent from the homepage, Writing and Archive and has no generated entry page.
5. Turn Draft off in Studio and save. Stop preview, pull the branch, rebuild and preview again. Open the sample from Writing. Verify the image after the text, original colours, alt in the accessibility tree, caption, credit, identifier and metadata. Check Archive. Only non-sample publications qualify for the three latest writing slots.
6. Restore Draft, save and repeat the absence checks after pulling and rebuilding. Record the tested commit and results. Return Studio to the normal editing branch. Discard the isolated test branch without merging. Uploaded files and Git history can remain public.

## Library publication

The single public master is `apps/library/data/catalogue.json`. Both GitHub and Studio edit this file. Follow the [validation and import procedure](../apps/library/README.md#public-master-and-updates) before saving. The CLI compares IDs against the current file before replacement. The CMS editor cannot enforce that comparison. Only add verified public category strings and arrays of subject tags. Never use these for private annotations.

1. Open [Librarian](../apps/librarian/README.md). New profiles are empty. Before updating the existing library, restore the latest private backup or import the entire current public catalogue JSON from the target branch. Check the count and existing IDs before adding books. A replacement is a complete snapshot, so publishing only new books would remove older entries. Save locally and keep a separate private backup outside the repository. Review public JSON before exporting catalogue.json. Never paste the backup or the original spreadsheet into Studio. Even rejected public commits can expose sensitive information.
2. After this release is authorised and available on GitHub, sign into Pages CMS via **Pages CMS**. Select d23-lab/ecosystem and the intended branch. For acceptance use a temporary branch from the release. Select **Library → Public catalogue JSON only**. This is a fixed JSON data file without form fields. Select all in the data editor, replace the contents with the complete public export and save. No application source changes are needed. Check the diff touches only apps/library/data/catalogue.json. There is no automatic upload from Librarian.
3. Under **Library → Reviewed gifts and wishlist**, keep format version 1. Add a verified title and unique ID. Supply only known metadata and source. Mark wishlist if applicable. Supply a confirmed work ID to link translations. Flag uncertain matches. Preferred languages are optional. These entries are public.
4. Reopen both files and verify IDs, count and a known ISBN. Review CI on the test branch. Check the assembled preview at /library/ and confirm the newly owned book is excluded from suggestions when identified by ISBN or work ID. Open /librarian/ in a fresh browser profile and confirm zero editions. Verify the approved titles are visible only in Library. Do not merge the acceptance branch. Only an approved merge or save to main runs the publication workflow. Wait for Deploy Archive to Pages to succeed and verify the live result. To recover, restore the previous public JSON using GitHub history and repeat the checks.

The [Pages CMS file configuration](https://pagescms.org/docs/configuration/content/) supports editing a fixed JSON file without fields. A media library would introduce a second file selection step and possible filename changes. The fixed path keeps the public input unambiguous. Authenticated editing requires an owner acceptance test.
