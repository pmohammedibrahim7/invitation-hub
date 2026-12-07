<script nonce="{{ Illuminate\Support\Facades\Vite::cspNonce() }}">document.documentElement.classList.add('invitation-booting');</script>
<style>
    html.invitation-booting #public-fallback{display:none}
    html.invitation-booting .invitation-page{visibility:hidden}
    #invitation-boot-loader{display:none}
    html.invitation-booting #invitation-boot-loader{position:fixed;inset:0;z-index:2147483000;display:grid;place-content:center;justify-items:center;gap:18px;margin:0;background:#faf7ef;color:#73624a;font:13px/1.6 Georgia,serif;text-align:center}
    #invitation-boot-loader>span{width:28px;height:28px;border:1px solid #ded2ba;border-top-color:#a28a5e;border-radius:50%;animation:invitation-boot-spin 1s linear infinite}
    @keyframes invitation-boot-spin{to{transform:rotate(360deg)}}
    @media(prefers-reduced-motion:reduce){#invitation-boot-loader>span{animation:none}}
</style>
