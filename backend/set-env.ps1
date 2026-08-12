$vars = @(
    @("NODE_ENV", "production"),
    @("MONGO_URI", "mongodb+srv://qitmeershehzad_db_user:QH8XMppQtzbhuCe8@cluster0.onp0llx.mongodb.net/school_management_system"),
    @("JWT_SECRET", "23e24b622212bfe477e30e3a2e694ae2722f63890e2af2bf2ad2ad73a2eba8d0"),
    @("JWT_EXPIRES_IN", "1d"),
    @("JWT_REFRESH_SECRET", "jh6k71zZurd3kPfNa8T60dRhikGBBNYTEP7LxI90iJg"),
    @("JWT_REFRESH_EXPIRES_IN", "7d"),
    @("SMTP_HOST", "smtp.gmail.com"),
    @("SMTP_PORT", "587"),
    @("SMTP_SECURE", "false"),
    @("SMTP_USER", "qetmeer.dev@gmail.com"),
    @("SMTP_PASS", "difi gvyj tfog grwz"),
    @("EMAIL_FROM", "School Management <qetmeer.dev@gmail.com>"),
    @("CLOUDINARY_CLOUD_NAME", "dhx4ogcxb"),
    @("CLOUDINARY_API_KEY", "897452547657881"),
    @("CLOUDINARY_API_SECRET", "c2UZq2bBXM5lWZ1T4EQ3q2iMTrI"),
    @("CLOUDINARY_UPLOAD_ENABLED", "true"),
    @("AI_API_KEY", "AQ.Ab8RN6KsS7EjbXPXB5hLsdnrCSFMeUauxWJtfbKi9pWWzTkauQ"),
    @("AI_BASE_URL", "https://generativelanguage.googleapis.com/v1beta"),
    @("AI_MODEL", "gemini-2.5-pro"),
    @("DEFAULT_USER_PASSWORD", "123"),
    @("FORCE_PASSWORD_CHANGE_ON_CREATE", "false")
)

# Link to original my-lms-backend project
vercel link --project my-lms-backend --yes

foreach ($pair in $vars) {
    $key = $pair[0]
    $val = $pair[1]
    Write-Host "Setting $key ..."
    # Remove existing first (ignore errors), then add fresh
    echo "y" | vercel env rm $key production 2>&1 | Out-Null
    $val | vercel env add $key production --yes 2>&1 | Select-Object -Last 1
}

Write-Host "`nAll env vars set! Redeploying my-lms-backend to production..."
vercel --prod --yes
