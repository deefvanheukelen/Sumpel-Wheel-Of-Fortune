# Sumpel Wheel of Fortune

Versie 0.1.6 — aanpasbaar rad van fortuin, gemaakt met gewone HTML, CSS en JavaScript.

## GitHub Pages
1. Maak een nieuwe repository (bijvoorbeeld `Sumpel-Wheel-Of-Fortune`).
2. Upload alle bestanden uit het ZIP-bestand rechtstreeks in de hoofdmap van de repository, inclusief `index.html`. Je hoeft niets te installeren of te compileren.
3. Open Settings → Pages → Build and deployment. Kies Deploy from a branch, branch main, map / (root) en Save.
4. Open vervolgens de GitHub Pages-URL die GitHub toont.

## Gebruik
- Veeg op het rad, links of rechts, of sleep met de muis. Sneller vegen geeft meer draaisnelheid; het rad loopt vanzelf uit. Je kunt ook op Draai het rad drukken.
- Klik onderaan op Instellingen om op een aparte pagina 2–32 vakken in te stellen. Gebruik de kleurkiezer naast elk vak of Willekeurige kleuren voor het hele rad. Met de fotoknop kies je een foto per vak en verplaats of zoom je die in het exacte taartstuk. Foto’s worden lokaal in IndexedDB bewaard, zonder upload naar een server.
- Zet Afvalmodus aan om na elke draai het gekozen vak uit de ronde te halen, tot er twee overblijven. Met Opnieuw beginnen zet je alle oorspronkelijke vakken (inclusief foto’s) terug. De ronde blijft bewaard na herladen; aanpassing van de indeling begint een nieuwe ronde.
- De indeling en geluidsinstelling blijven lokaal in de browser bewaard. Er is geen account, backend, tracking of externe bibliotheek.
- Het ratelgeluid wordt in de browser gemaakt; geluid kan pas na een gebruikersinteractie spelen.
- De browser kan de web-app als PWA installeren via het browser-menu; de installatie vraagt om de fullscreenweergave (met standalone als terugval). Na het eerste succesvolle online bezoek is de app ook offline bruikbaar, als de browser de serviceworker en caches toestaat.
- Het rad vult vanaf het openen automatisch het volledige beschikbare scherm en centreert zich op de kortste schermafmeting. De instellingen staan linksonder, draaien rechtsonder en het resultaat verschijnt als pop-up. De knop rechtsboven verbergt ook de browserbalk als de browser de Fullscreen API ondersteunt.
- Vakken zijn gelijk. Zeer lange teksten of veel smalle vakken kunnen op het rad zelf afgekort worden; de volledige tekst blijft zichtbaar in de instellingen en het resultaat.

## Lokale test
Open `index.html` rechtstreeks in de browser voor basisgebruik, of serveer de bestanden via een lokale webserver voor serviceworker/PWA-ondersteuning. Voor de pure rekenfuncties: `node wheel-core.test.cjs`.

## Updates
Bij een volgende uitgave het versienummer in `index.html` en de SW-cacheversie in `sw.js` verhogen. De lokale configuratiesleutel niet wijzigen.
