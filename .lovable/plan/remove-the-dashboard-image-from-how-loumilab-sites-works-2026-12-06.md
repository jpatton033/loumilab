# Remove the dashboard image from "How Loumilab Sites works."

On the Sites page, the dashboard screenshot under step 5 ("Expand as you grow") will be removed. The five numbered steps stay as they are and fill the section on their own.

## Technical details
- `src/pages/Orders.tsx`: delete the `<img src={dashboardShot} …>` in the how-it-works section; drop the two-column grid wrapper so the step list stands alone (max width kept readable).
- Remove the `dashboardShot` import if nothing else uses it.
- Check the section at desktop and phone widths.
