# Troubleshooting Guide

## ✅ Switched to PostgreSQL

Database is now using PostgreSQL. Server needs restart to apply.

## ⚠️ Missing Image Files

### Issue:
Images are not displaying because the physical image files are missing from the filesystem.

### What We Found:
- ✅ Database has image URLs (4 images in `provider_gallery`)
- ✅ Upload folders exist: `uploads/c9b21cdf.../` and `uploads/8ac388d9.../`
- ❌ **Image files are missing** from these folders (0 items in each)

### Image URLs in Database:
```
c9b21cdf-542f-41f3-8f39-9be6cda9b2a6:
  - http://192.168.0.129:3000/uploads/c9b21cdf.../1759358445424_gallery-1759358445413.jpg
  - http://192.168.0.129:3000/uploads/c9b21cdf.../1759358448145_gallery-1759358448109.jpg

8ac388d9-09d7-41ea-b97b-8af0382185eb:
  - http://192.168.0.129:3000/uploads/8ac388d9.../1759908835393_gallery-1759908835387.jpg
  - http://192.168.0.129:3000/uploads/8ac388d9.../1759947984805_gallery-1759947978514.jpg
```

### Why Images Are Missing:
1. Files were never uploaded (only URLs were saved)
2. Files were deleted/cleaned up
3. Files are in a different location
4. Upload process failed but database was updated

### Solution:
**Re-upload the images** through the application. The upload system is working:
- ✅ Server configured to serve `/uploads` folder
- ✅ Upload endpoint available: `POST /api/v1/uploads/image`
- ✅ Folders are created automatically
- ✅ CORS headers properly configured

## 🔍 API Issues

To diagnose API problems, please provide:

1. **Which API endpoints are failing?**
   - Login/Register?
   - Profile updates?
   - Case creation?
   - Image uploads?

2. **What errors do you see?**
   - Browser console errors?
   - Backend log errors?
   - HTTP status codes (404, 500, etc.)?

3. **When did it start?**
   - After switching to PostgreSQL?
   - After migration?
   - Specific action that triggers it?

## 🔧 Quick Checks

### 1. Verify Server is Running
```bash
# Check if backend is running on port 3000
curl http://192.168.0.129:3000/api/v1/health
```

### 2. Check Database Connection
Look for these logs on server start:
- ✅ "Connected to PostgreSQL database"
- ✅ "ServiceText Pro Backend started"

### 3. Test Image Upload
```bash
# Upload a test image
POST http://192.168.0.129:3000/api/v1/uploads/image
Body: {
  "userId": "your-user-id",
  "filename": "test.jpg",
  "data": "data:image/jpeg;base64,/9j/4AAQ..."
}
```

### 4. Check Upload Folder Permissions
```bash
# Ensure backend can write to uploads folder
ls -la uploads/
```

## 📝 Next Steps

1. **Restart backend server** to apply PostgreSQL switch
2. **Re-upload images** through the application UI
3. **Report specific API errors** for targeted debugging
4. **Check browser console** for detailed error messages

## 💡 Common Issues

### Images Not Loading
- ✅ Database migration: Complete
- ❌ File migration: **Files need to be re-uploaded**
- Solution: Use the app to upload images again

### API 404 Errors
- Check if endpoint exists in routes
- Verify URL format matches backend expectations
- Check authentication token is valid

### API 500 Errors
- Check backend logs for stack traces
- Verify database schema matches code expectations
- Check for missing required fields

### CORS Errors
- Backend CORS is configured for: `http://192.168.0.129:3002`
- Verify frontend is running on this URL
- Check browser console for specific CORS error
