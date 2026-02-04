# Generate self-signed certificate for local HTTPS testing
$cert = New-SelfSignedCertificate -DnsName "localhost", "192.168.1.4" -CertStoreLocation "cert:\CurrentUser\My" -NotAfter (Get-Date).AddYears(1)

# Export certificate
$pwd = ConvertTo-SecureString -String "rentar123" -Force -AsPlainText
Export-PfxCertificate -Cert $cert -FilePath ".\cert.pfx" -Password $pwd

# Convert to PEM format (for http-server)
Write-Host "Certificate generated successfully!"
Write-Host "Certificate Thumbprint: $($cert.Thumbprint)"
