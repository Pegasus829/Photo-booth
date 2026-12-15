---
title: Open-source alternative to wedding and event photo apps
description: "Guestroll is a free, self-hosted, open-source alternative to hosted guest photo apps and shared cloud albums: QR code, no app, no account, photos on your own server."
---

# An open-source alternative to event photo apps

There are three usual ways to collect guests' photos. Guestroll is a fourth:
the convenience of a QR code, on a server you own.

## Hosted guest photo apps

Services like WedShoots, Wedibox, POV, Kululu or GuestPix let guests send
photos through a QR code or an app. They are quick to set up. Your photos live
on their servers, under their terms, for as long as they keep them, and most of
them charge per event or by subscription, sometimes with a limited free tier.

Guestroll does the same job from your own server: no subscription, no photo or
guest limit, nothing that expires unless you choose so, and the code is open
for anyone to read.

## Shared cloud albums

A Google Photos or iCloud shared album is free, but guests often need an
account or a given phone, everyone sees everything as soon as it's added, and
the album lives in a big tech company's cloud. With Guestroll guests need no
account, see only their own photos until you share the album, and you can
approve photos before anyone sees them.

## Other self-hosted software

Photo libraries like Immich or Nextcloud can accept uploads through a shared
link. They are made to store and browse photos, not to run an event: no camera
opening from the QR code, no live wall, no moderation queue, no challenges or
guestbook. Guestroll is focused on the event and can send the album to them
afterwards ([photo library sync](./photo-library)).

## Side by side

| | Guestroll | Hosted guest photo apps | Shared cloud album |
|---|---|---|---|
| Price | Free, MIT | Per event or subscription | Free |
| Where photos are stored | Your server or S3 bucket | The provider's servers | Google or Apple |
| Guests install an app or sign in | No | Depends on the service | Often |
| Guests see each other's photos | Only if you share the album | Usually | Yes |
| Moderation before display | Yes | Depends on the plan | No |
| Live wall on a projector | Yes | Depends on the plan | No |
| Photo or guest limit | Your disk | Depends on the plan | Storage quota |
| Source code | Open | Closed | Closed |

What hosting it yourself costs: a server or a Raspberry Pi, a domain name and
an HTTPS certificate, and keeping an eye on backups. The
[deployment guide](./deployment) covers all of it.

*Product names are trademarks of their owners. This page describes the usual
kinds of services, as of December 2026; each service's plans and features change,
check theirs before you choose.*

## Frequently asked questions

### Is there a free alternative to paid wedding photo apps?

Yes. Guestroll is free and open source. You install it once on your own server and use it for as many weddings and events as you like.

### What is the best self-hosted app to collect guests' photos?

Guestroll is made for that job: guests scan a QR code and take photos in the browser, and the hosts get one private album with moderation, a live wall and gallery links. Photo libraries such as Immich or Nextcloud are better for storing photos afterwards, and Guestroll can sync the album to them.

### Can I move my photos out of Guestroll?

Yes, at any time. Download the album as one ZIP, or sync it to a photo library. The photos are plain files in your own volume or bucket.
