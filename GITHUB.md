# Publish after the local search test

1. Extract this ZIP into a new folder. Keep the keys only in .env. Never paste secrets into GitHub or a screenshot. Replace any previously exposed credentials in the relevant provider dashboard.
2. In VS Code open this folder. Select Source Control and Initialize Repository.
3. Review Changes. You should see .gitignore, .env.example with blank values, README.md and the source files. Stop if .env, credential files or private data appear. Do not force-add ignored files.
4. Stage the intended files, enter "Add Flexi Hotels with three hotel search sources" and click Commit.
5. Choose Publish Branch or Publish to GitHub. Sign in using your own browser. Choose a new private repository named flexi-hotels unless that name is already used. Avoid overwriting existing work.
6. Open the repository on GitHub. Check that .env is absent and .env.example contains no real credentials. Review provider terms and photo permissions before making it public.

GitHub Pages alone cannot run this Node backend. Never put server keys in browser code to work around that limitation.
