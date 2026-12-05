# Readability correction — 1.630.0

The user's readability feedback supersedes the initial all-pixel UI lettering.
Functional UI text now uses local Inter: headings, short controls, tabs, navigation,
names, data, scores and update copy. Pixelify remains on the DFL wordmark and large
exported graphic lettering. All16-bit artwork, pixel icons, Medicine Wheel themes
and existing action-driven motion stay. Broadcast captions/status labels are
larger, stadium opacity is24%, and text stays on clear night surfaces. The original
rollout below is retained as design history.

# End Zone ’94 — 1.629.0

Selected visual: displayed arcade option 1, End Zone ’94. The source mock is
852 × 1846 px, representing a 390 × 844 mobile viewport. This is an extension of
the existing production app, not a new prototype or a change to league data.

`css/endzone-arcade.css` is the final shared presentation layer. Pixelify Sans
(variable 400–700, locally served WOFF2, OFL) is the arcade display face. Inter
remains the face for actual player/team identities, prose, native inputs and
detailed stats. The shared navigation sprites use MIT-licensed Pixelarticons;
original logo, member pictures, NFL logos and functional fire/frost assets remain.
Licenses are in `fonts/pixelify-sans-OFL.txt` and `fonts/pixelarticons-MIT.txt`.

The broadcast renderer retains editable HTML and actual routes, years, scores,
units, package destinations and player identity. Award portraits are editorial
athletes, not member profile pictures. The new generated 16-bit assets are:

| Asset | Purpose |
| --- | --- |
| `arcade-stadium.webp` | Shared night stadium and field |
| `arcade-quarterback.webp` | Pointing quarterback / Daily |
| `arcade-runner.webp` | Ball carrier / Daily |
| `arcade-defender.webp` | Defender / Daily |
| `arcade-champion.webp` | Champion holding trophy, complete arms |
| `arcade-chip.webp` | Flaming toilet and helmet / Chip Eater |
| `arcade-rivalry.webp` | Opposing helmeted football players |
| `arcade-ring.webp` | Championship ring / league history |
| `arcade-record.webp` | Football award / record book and events |
| `arcade-press.webp` | Helmet, clipboard and microphone / news |

The ten web-ready assets total 994,292 bytes. The local Latin variable display
font is 12,016 bytes. Lossless generation originals remain in the task workspace;
production uses WebP quality 86 with original dimensions and alpha. The art has
no baked-in names, scores or dates. Sports photos keep their natural rendering;
only pixel illustrations receive `image-rendering:pixelated`.

Dark and Light retain their Medicine Wheel palettes and aliases. All broadcast
stories deliberately use the same scoped night stadium surface, including in
Light. Caption/action backgrounds protect text contrast against the illustrated
crowd. No new theme choice, scroll animation, repaint loop or graphics library
was added. Native tabs/swipes, portrait flights, player score effects and video
controls retain their existing controllers and reduced-motion behavior.

Home keeps its real matchup, actionable advice, playoff feature and Wall-last
ordering. Its two equal highlight previews link into the complete reel. The
reference's fictitious clip captions, timezone suffix and invented date/season
values are not copied into live product data. The extra playoff content remains,
so its position changes what fits above the fold compared with the mock.
