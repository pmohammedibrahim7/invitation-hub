<?php

// The browser and API share one origin. No cross-origin API clients are enabled.
return ['paths'=>['api/*',env('ADMIN_PATH', 'admin').'/*','invite/*'],'allowed_methods'=>['GET','HEAD','POST','PUT','PATCH','DELETE','OPTIONS'],'allowed_origins'=>[],'allowed_origins_patterns'=>[],'allowed_headers'=>['Content-Type','X-CSRF-TOKEN','X-XSRF-TOKEN','Accept'],'exposed_headers'=>[],'max_age'=>0,'supports_credentials'=>false];
