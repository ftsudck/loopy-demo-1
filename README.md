# loopy. Human Frontier

The redesigned homepage for [www.loopy.school](https://www.loopy.school/). It runs on static HTML, CSS and vanilla JavaScript. Python is loaded when its lesson is selected. Geist and the visual assets are served locally.

## Review the site

Open the standalone preview shipped beside the deployment ZIP, or run the site folder through a local web server.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [localhost:8080](http://localhost:8080/). The preview form validates addresses and shows a test confirmation without sending them. Live submissions are enabled on `https://www.loopy.school` and `https://loopy.school`. Add `?preview=1` to either production URL to review the form in test mode there, too.

The uploaded site is preserved in the local `main` baseline. The implementation is on `redesign/human-frontier-v3`.

## Deploy on GitHub Pages

1. Extract the deployment ZIP. Open the existing site repository from its current default branch and create a review branch, such as `redesign/human-frontier-v3`.
2. Copy the extracted files into the repository root. Include the `assets/` directory, `CNAME` and the hidden `.nojekyll` file. Review the changes alongside any commits made since the supplied ZIP.
3. Push the review branch and open a pull request. Use the local or standalone preview for founder and CTO review. Merge only after approval.
4. In the existing repository's **Settings → Pages**, confirm the publishing source is **Deploy from a branch**, **main**, **/(root)**, with the custom domain **www.loopy.school** and HTTPS enforced. Keep the existing DNS records in place. [GitHub Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
5. Check the Pages deployment in **Actions**. On the custom domain, verify the hero, lessons, early-access confirmation and 404. Use an approved test address for the live signup and confirm the entry reached the existing waitlist spreadsheet. Revert the merge through GitHub to restore the previous site if needed.

The production form retains the existing Google Apps Script endpoint and posts the same URL-encoded `email` field. Successful signup still depends on a `registered` response. The browser checks intercept that request to test success, validation, failure and retry without touching the production waitlist.

## Changed files

| File | Changes |
| --- | --- |
| `index.html` | Human Frontier homepage, original orbital and system diagrams, updated metadata, early access and anchor navigation |
| `styles.css` | Responsive design system, interaction states, focus styles and reduced-motion support |
| `main.js` | Working traffic spike challenge, responsive navigation, existing lesson controls and viewport-aware animation |
| `python.js` | Original browser Python subset, loaded on demand with bounded editor and output sizes |
| `waitlist.js` | Origin-based preview guard around the existing production integration |
| `404.html` | Branded fallback page |
| `assets/` | Optimized Loop icon, refreshed social image, self-hosted Geist and its license |

The BlackBook displays fictional records for a planned product feature. Simulation response times are illustrative.

## Verification

Chrome browser checks covered the eight widths in the brief from 320px to 1920px, keyboard navigation, all four interactive examples, disclosures, reduced motion, the standalone preview and the 404. The automated accessibility scan found zero violations in its WCAG AA ruleset.

One throttled mobile localhost run measured 1.64s Largest Contentful Paint and 0.000 Cumulative Layout Shift. Treat these as lab measurements. Field Core Web Vitals and the live waitlist submission remain to be verified on release.
