console.log("Stakent Dashboard Initialized");

// Basic interaction example: Sidebar active state toggle
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
        // Remove active from all
        document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
        // Add to clicked (if it was a real link we'd let navigation happen, but for demo we toggle)
        e.currentTarget.classList.add('active');
    });
});
