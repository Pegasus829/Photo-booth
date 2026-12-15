---
title: Self-hosted wedding photo sharing with a QR code
description: "Collect every guest's wedding photos in one private album: guests scan a QR code on the table, their camera opens, no app and no account. Self-hosted, free and open source."
---

# Self-hosted wedding photo sharing

Your photographer covers the ceremony and the portraits. Your guests cover
everything else: the cocktail, the speeches seen from table 7, the dance floor
at 2 a.m. Those photos usually stay on a hundred phones. Guestroll gathers them
in one album that belongs to you, on your own server.

[Try the demo](https://demo.guestroll.leoderoin.fr) · [Install it](./getting-started)

## How it works on the day

1. **A QR code on every table.** Guestroll prints an A4 table card with your
   names, the date and the code. You can give each table its own code to know
   where each photo was taken ([setting up tables](./admin-guide#setting-up-tables)).
2. **Guests scan and shoot.** The code opens a web page with a shutter button.
   No app to install, no account to create, on any iPhone or Android. Photos are
   sent as soon as they are taken and retried when the venue's 4G drops.
3. **Everything lands in your album**, with the name of whoever took each photo.
   You approve photos first, or publish and hide later.

## What makes it fit a wedding

- **Private by default.** Guests see their own photos. They see the others'
  only if you share the album, and nothing reaches the projector before you
  approve it when moderation is on. See [security](./security).
- **A live wall** for the projector at the reception, one print at a time, a
  mosaic or a grid, with the QR code in a corner.
- **Photo challenges and a guestbook**: "the bride's shoes", "a selfie with
  the grandparents", a few words or a voice note for the couple.
- **The programme of the day**: ceremony, cocktail, dinner, party. Each photo
  falls into its moment ([moments](./admin-guide#moments)).
- **After the wedding**: a gallery link protected by a password, the whole
  album as one ZIP, a slideshow video with your music, a
  [photo book](./admin-guide#photo-book) PDF for the print shop.
- **Your look**: your colours, your logo in the QR code, frames drawn on the
  photos ([customization](./customization)).

## Why host it yourself

Hosted wedding apps keep your photos on their servers and usually charge per
event. With Guestroll the photos stay on your own server or in your own S3
bucket, there is no plan or photo limit, and the code is open source under the
MIT license. One Docker container runs it, a Raspberry Pi included. See
[how it compares](./alternatives).

## Before the big day

- Put it behind **HTTPS**: phones only open the camera on secure pages
  ([deployment](./deployment#https-and-reverse-proxies)).
- **Test with your own phone** on the venue's network, a week before.
- Print one card per table, and one near the bar.
- Choose whether photos need your approval before guests and the wall see them.
- Ask a friend to keep an eye on the admin during the reception.

## Frequently asked questions

### Do guests need to download an app?

No. The QR code opens a web page in the phone's browser, and the shutter button opens the phone's own camera. No app, no account, no sign-in.

### Can guests see everyone's wedding photos?

Only if you decide so. By default each guest sees the photos they took. You can share the album with guests during or after the wedding, and keep any photo out of it.

### Where are the wedding photos stored?

On your own server, in a Docker volume, or in an S3-compatible bucket you own. Guestroll sends them nowhere else.

### How much does it cost?

Guestroll is free and open source under the MIT license, with no per-event price and no photo limit. You only pay for the server you run it on, if you don't already have one.

### Does it work with a bad connection at the venue?

Yes. Photos are resized on the phone, queued, and sent again when the connection comes back, so a guest can keep shooting while the network is slow.

### Can guests send videos?

Yes, when you allow videos for the event. Their length and size have limits you set in the configuration.
