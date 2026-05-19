# SimplePSM - Product Requirements Document

## 1. Overview
SimplePSM is a multi-tenant staff attendance system featuring real-time monitoring, AI verification features, automated reporting, and Telegram notifications.

## 9. Attendance & Verification System
The platform utilizes multiple verification layers to ensure staff check-ins are authentic and reliable.

### 9.1 GPS & Timestamp Verification
Check-ins require active location data and server-validated timestamps.

### 9.2 Real-time Capture
Users cannot upload existing photos for check-in; they must take a live photo.

---

# 9.3 AI Selfie Verification & Identity Matching

SimplePSM includes an intelligent selfie verification system designed to reduce attendance fraud and impersonation.

---

## Verification Flow

### Step 1 — Staff Check-In Selfie Capture
During check-in or check-out:
* The staff is required to take a live selfie.
* The image is captured in real time using the device camera.

---

### Step 2 — Face Matching Process
The system automatically compares:
* The live selfie
  WITH
* The registered staff profile photo stored in the database.

The system checks for:
* Facial similarity
* Identity match confidence
* Possible impersonation

---

## Verification Outcomes

### A. Verified Match
If the selfie aligns with the registered profile:
* Attendance is approved automatically.
* Attendance logs are saved successfully.

Example:
```text
Status: Verified
Confidence Match: 96%
```

---

### B. Suspicious / Mismatch Detection
If the system detects:
* A low facial match score
* Different facial structure
* Possible impersonation

then:

### The system will automatically:
* Flag the attendance attempt
* Notify HR/Admin instantly
* Save the suspicious selfie
* Save GPS location and timestamp
* Mark attendance as “Pending Review”

---

## HR Notification Example
Example notification:
> “Possible identity mismatch detected for John Doe during check-in at 8:03 AM. Attendance requires review.”

The notification may include:
* Staff name
* Registered profile image
* Live selfie image
* Match confidence percentage
* GPS location
* Device information
* Timestamp

---

# HR Review Dashboard
HR/Admin can:
* Approve attendance manually
* Reject attendance
* Request clarification
* Monitor repeated violations

---

# Smart Fraud Detection Features
The system can also detect:
* Multiple failed verification attempts
* Duplicate attendance attempts
* Suspicious device changes
* Fake GPS attempts
* Reused photos/screenshots
* Camera spoofing attempts

---

# Future AI Expansion
In advanced versions, the AI verification system can support:
* Liveness detection
* Blink detection
* Motion verification
* Anti-spoofing technology
* Face recognition analytics

This helps ensure:
* Real human verification
* Reduced impersonation
* More secure attendance tracking

---

# Business Advantage
This feature becomes one of SimplePSM’s strongest selling points because many attendance systems only rely on:
* GPS
  OR
* Manual check-ins

SimplePSM combines:
* GPS verification
* Timestamp verification
* Live selfie capture
* AI facial matching

creating a much more reliable workforce verification system for businesses.
