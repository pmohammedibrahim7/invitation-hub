<?php

namespace App\Modules\Features;

enum Feature: string
{
    case CardInvitations = 'card_invitations';
    case Bismillah = 'bismillah';
    case InvitationMessage = 'invitation_message';
    case Parents = 'parents';
    case DuaOne = 'dua_1';
    case DuaTwo = 'dua_2';
    case Countdown = 'countdown';
    case Gallery = 'gallery';
    case Music = 'music';
    case Video = 'video';
    case Rsvp = 'rsvp';
    case GoogleMaps = 'google_maps';
    case Family = 'family_members';
    case BestCompliments = 'best_compliments';
    case CustomSections = 'custom_sections';
}
