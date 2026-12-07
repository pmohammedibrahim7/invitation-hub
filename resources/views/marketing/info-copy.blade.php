        @switch($page)
            @case('about')
                <p class="site-lead">An online home for the invitation you’ll share with the people closest to you.</p>
                <h2>Choose a design</h2>
                <p>Browse invitations by style or ceremony. Open a template to see how the layout presents dates, details, and names.</p>
                <h2>Make it yours</h2>
                <p>Send your preferred design and share the wedding information you have. We’ll follow up about the ceremony details, photos, and RSVP options you want to include.</p>
                <h2>Share with your guests</h2>
                <p>Your finished invitation has one link for guests to find the schedule, venue, and RSVP details you choose to publish.</p>
                <a class="site-button" href="{{ route('site.templates') }}">Browse templates</a>
                @break
            @case('privacy')
                @include('marketing.privacy-copy')
                @break
            @case('terms')
                @include('marketing.terms-copy')
                @break
        @endswitch