export function finishInitialInvitationLoad() {
    document.documentElement.classList.remove('invitation-booting');
    document.getElementById('invitation-boot-loader')?.remove();
}
