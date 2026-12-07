<?php

namespace App\Modules\Leads\Domain;

enum PaymentStatus: string
{
    case NotPaid = 'not_paid';
    case AdvancePaid = 'advance_paid';
    case FullyPaid = 'fully_paid';
}
