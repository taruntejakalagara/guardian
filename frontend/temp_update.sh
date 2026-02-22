#!/bin/bash
# Calculate responsive bottom spacing
# bottomNav takes ~110px (12% of typical screen)
# bottomSection should be 15% from bottom to leave room for nav
sed -i '' 's/bottomSection: { position: '\''absolute'\'', bottom: [0-9]*,/bottomSection: { position: '\''absolute'\'', bottom: '\''15%'\'',/' src/screens/GenZHomeScreen.tsx
