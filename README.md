# Sumpel Wheel of Fortune

Versie 0.1.2 — aanpasbaar rad van fortuin, gemaakt met gewone HTML, CSS en JavaScript.

## GitHub Pages
1. Maak een nieuwe repository (bijvoorbeeld `Sumpel-Wheel-Of-Fortune`).
2. Upload alle bestanden uit het ZIP-bestand rechtstreeks in de hoofdmap van de repository, inclusief `index.html`. Je hoeft niets te installeren of te compileren.
3. Open Settings → Pages → Build and deployment. Kies Deploy from a branch, branch main, map / (root) en Save.
4. Open vervolgens de GitHub Pages-URL die GitHub toont.

## Gebruik
- Veeg op het rad, links of rechts, of sleep met de muis. Sneller vegen geeft meer draaisnelheid; het rad loopt vanzelf uit. Je kunt ook op Draai het rad drukken.
- Klik Instellingen of Aanpassen om op een aparte pagina 2–32 vakken in te stellen. Gebruik de kleurkiezer naast elk vak of Willekeurige kleuren voor het hele rad.
- De indeling en geluidsinstelling blijven lokaal in de browser bewaard. Er is geen account, backend, tracking of externe bibliotheek.
- Het ratelgeluid wordt in de browser gemaakt; geluid kan pas na een gebruikersinteractie spelen.
- De browser kan de web-app als PWA installeren via het browser-menu. Na het eerste succesvolle online bezoek is de app ook offline bruikbaar, als de browser de serviceworker en caches toestaat.
- Volledig scherm centreert het rad en benut nagenoeg de volledige kortste schermafmeting; de bediening staat in de hoeken. Het resultaat verschijnt als pop-up. Bij browsers zonder Fullscreen API vult de speelstand de beschikbare viewport.
- Vakken zijn gelijk. Zeer lange teksten of veel smalle vakken kunnen op het rad zelf afgekort worden; de volledige tekst blijft zichtbaar in de lijst en het resultaat.

## Lokale test
Open `index.html` rechtstreeks in de browser voor basisgebruik, of serveer de bestanden via een lokale webserver voor serviceworker/PWA-ondersteuning. Voor de pure rekenfuncties: `node wheel-core.test.cjs`.

## Updates
Bij een volgende uitgave het versienummer in `index.html` en de SW-cacheversie in `sw.js` verhogen. De lokale configuratiesleutel niet wijzigen.
