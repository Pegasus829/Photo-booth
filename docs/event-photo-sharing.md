---
title: QR code photo sharing app for events and parties
description: "A QR code photo app for birthdays, parties, corporate events and reunions: guests scan, take photos in the browser, and every photo lands in the organizer's private album. Self-hosted and free."
---

# QR code photo sharing for events

A birthday, a company party, a school reunion, a conference, a christening:
dozens of people take photos, and the organizer never sees most of them.
Guestroll is a photo sharing app that runs in the browser. Guests scan a QR
code, take photos, and the organizer gets them all in one private album.

[Try the demo](https://demo.guestroll.leoderoin.fr) · [Install it](./getting-started)

## How it works

1. **Create an event** in the admin and print its QR code: a poster, a table
   card, or one code per table or place ("Bar", "Dance floor", "Stand B").
2. **Guests scan it** with the phone's camera. A web page opens with a shutter
   button: no app, no account.
3. **Photos arrive in your album** within seconds, with the name each guest
   typed. Show them on a live wall, approve them, download them.

## For every kind of event

| Event | What helps |
|---|---|
| Birthday or family party | A shared album for everyone afterwards, behind a password |
| Company party or seminar | Moderation before anything is shown, several organizers with their own events |
| Conference or trade show | One QR code per room or stand, stats by place and by hour |
| Reunion or anniversary | Photo challenges and a guestbook with voice notes |
| Several events a year | One container serves as many events as your disk holds |

## Features organizers use most

- A [QR code designer](./customization) with your colours and logo, scan-tested presets, PNG and SVG.
- [Moderation](./admin-guide#photos): approve first or hide later, favourites, bulk actions.
- A [live wall](./admin-guide#qr-sharing) for a projector or a TV.
- [Gallery links](./admin-guide#gallery-links) with a password and an expiry date.
- A [dashboard](./admin-guide#dashboard): photos, guests, uploads hour by hour.
- Owners and organizers: [each organizer sees only their events](./admin-guide#team-owners).
- Five languages for guests: English, French, Italian, Spanish and German.

## Self-hosted

Guestroll runs as one Docker container, with SQLite and a folder of photos, or
any S3-compatible bucket. It needs no external service and sends your photos
nowhere. It is free and open source under the MIT license. See
[deployment](./deployment) and [how it compares](./alternatives).

## Frequently asked questions

### What is a QR code photo sharing app?

A page guests open by scanning a QR code at the event. They take or pick photos on their phone, and the photos go straight to the organizer's album instead of staying on each phone or in group chats.

### Does every guest need a smartphone app?

No. Guestroll works in the phone's web browser on iPhone and Android. Guests only scan the code and type a name.

### How many guests and photos can an event have?

There is no limit in Guestroll itself. The only limit is your disk or your storage bucket, and the upload size you configure.

### Can I run several events at the same time?

Yes. Each event has its own QR code, album and settings, and organizers only see the events they were given.

### Is it free?

Yes. Guestroll is open source under the MIT license, with no paid plan. You host it on your own server.
