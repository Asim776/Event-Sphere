# 🎉 EventSphere - Event Management Platform

A comprehensive event management system built with MERN stack (MongoDB, Express.js, React, Node.js).

## 📚 Quick Navigation

- **[QUICK_START.md](QUICK_START.md)** - Fast 2-minute setup
- **[SETUP_GUIDE.md](SETUP_GUIDE.md)** - Complete detailed setup guide
- **[PRESENTATION_CHECKLIST.md](PRESENTATION_CHECKLIST.md)** - Presentation day checklist

## 🚀 Super Quick Start

### Windows Users:
1. Double-click `setup-windows.bat`
2. Wait for installation
3. Follow the instructions shown

### Manual Setup:

**Terminal 1 - Backend:**
```bash
cd backend
npm install
npm run seed:admin
npm start
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm install
npm start
```

## 🔐 Default Login

**Admin Account:**
- Email: `admin@eventsphere.com`
- Password: `Admin@123`

## 🌟 Features

### Admin Dashboard
- ✅ Create and manage events
- ✅ Upload event images
- ✅ Manage sessions and booths
- ✅ Review exhibitor applications
- ✅ Track event registrations
- ✅ User management

### Attendee Portal
- ✅ Browse and search events
- ✅ Register for events
- ✅ Bookmark sessions
- ✅ View exhibitors and booths
- ✅ Profile management

### Exhibitor Portal
- ✅ Apply for events
- ✅ Select booths
- ✅ Track application status
- ✅ View event statistics

## 🛠️ Tech Stack

**Frontend:**
- React 18 with TypeScript
- Tailwind CSS
- React Router
- Axios
- Framer Motion
- SweetAlert2

**Backend:**
- Node.js + Express
- MongoDB + Mongoose
- JWT Authentication
- Bcrypt for password hashing
- Multer for file uploads
- Zod for validation

## 📁 Project Structure

```
EventSphere/
├── backend/              # Node.js backend
│   ├── src/
│   │   ├── models/      # MongoDB models
│   │   ├── controllers/ # Route controllers
│   │   ├── routes/      # API routes
│   │   ├── middleware/  # Auth & error handling
│   │   └── scripts/     # Utility scripts
│   └── package.json
│
├── frontend/            # React frontend
│   ├── src/
│   │   ├── components/ # Reusable components
│   │   ├── pages/      # Page components
│   │   ├── services/   # API service layer
│   │   └── context/    # React context
│   └── package.json
│
└── Documentation files
```

## 🔧 Environment Setup

### Backend (.env)
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/eventsphere
JWT_SECRET=your-secret-key
CLIENT_URL=http://localhost:3000
```

### Frontend (.env)
```env
REACT_APP_API_URL=http://localhost:5000/api
```

## 📝 Available Scripts

### Backend
```bash
npm start          # Start production server
npm run dev        # Start development server with nodemon
npm run seed:admin # Create admin user
```

### Frontend
```bash
npm start    # Start development server
npm build    # Build for production
npm test     # Run tests
```

## 🔗 Access Points

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000/api
- **Admin Dashboard:** http://localhost:3000/admin/dashboard

## 📋 Prerequisites

- Node.js v14 or higher
- MongoDB v4.4 or higher
- npm or yarn

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Mac/Linux
lsof -i :5000
kill -9 <PID>
```

### MongoDB Connection Failed
```bash
# Windows
net start MongoDB

# Mac
brew services start mongodb-community

# Linux
sudo systemctl start mongod
```

## 📱 Demo Accounts

You can create test accounts during presentation:

**Attendee:**
- Email: attendee@test.com
- Password: Test@123

**Exhibitor:**
- Email: exhibitor@test.com
- Password: Test@123

## 🎯 API Endpoints

### Authentication
- POST `/api/auth/register` - Register new user
- POST `/api/auth/login` - Login user
- GET `/api/auth/me` - Get current user

### Events (Admin)
- GET `/api/events` - Get all events
- POST `/api/events` - Create event
- PUT `/api/events/:id` - Update event
- DELETE `/api/events/:id` - Delete event
- POST `/api/events/:id/publish` - Publish event

### Attendee
- GET `/api/attendees/events` - Browse events
- POST `/api/attendees/events/:id/register` - Register for event
- POST `/api/attendees/sessions/:id/bookmark` - Bookmark session
- GET `/api/attendees/bookmarks` - Get bookmarks

### Exhibitor
- GET `/api/exhibitors/events` - Get available events
- POST `/api/events/:id/apply` - Apply for event
- POST `/api/exhibitors/applications/:id/select-booth` - Select booth

## 🎬 For Presentation

1. **Start MongoDB**
2. **Run Backend** (Terminal 1): `cd backend && npm start`
3. **Run Frontend** (Terminal 2): `cd frontend && npm start`
4. **Login as Admin**: admin@eventsphere.com / Admin@123
5. **Demo Features**

## 📄 License

This project is created for educational purposes.

## 👨‍💻 Author

EventSphere - Event Management System

---

## 🆘 Need Help?

Check these files:
- `QUICK_START.md` - Fast setup commands
- `SETUP_GUIDE.md` - Detailed setup instructions
- `PRESENTATION_CHECKLIST.md` - Presentation preparation

**Good luck with your presentation! 🚀**

