# EventSphere - Complete Setup Guide

## 📋 Prerequisites

Before starting, make sure you have these installed on the computer:

1. **Node.js** (v14 or higher) - [Download here](https://nodejs.org/)
2. **MongoDB** - [Download here](https://www.mongodb.com/try/download/community) OR use MongoDB Atlas (cloud)
3. **Git** (optional, if cloning from repository)

---

## 🚀 Quick Setup Steps

### Step 1: Extract/Clone the Project

If you have a ZIP file:
```bash
# Extract the ZIP file to a folder
# Then navigate to the project folder
cd EventSphere
```

If using Git:
```bash
git clone <your-repository-url>
cd EventSphere
```

---

### Step 2: Setup Backend

1. **Navigate to backend folder:**
```bash
cd backend
```

2. **Install dependencies:**
```bash
npm install
```

3. **Create environment file:**

Create a file named `.env` in the `backend` folder with this content:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/eventsphere

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# CORS Configuration
CLIENT_URL=http://localhost:3000
```

**Note:** If using MongoDB Atlas (cloud), replace `MONGODB_URI` with your Atlas connection string:
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/eventsphere?retryWrites=true&w=majority
```

4. **Create Admin User (Important!):**
```bash
npm run seed:admin
```

This creates an admin account:
- **Email:** admin@eventsphere.com
- **Password:** Admin@123

5. **Start the backend server:**
```bash
npm start
```

✅ Backend should now be running on `http://localhost:5000`

---

### Step 3: Setup Frontend

1. **Open a NEW terminal/command prompt**

2. **Navigate to frontend folder:**
```bash
cd EventSphere/frontend
```

3. **Install dependencies:**
```bash
npm install
```

4. **Create environment file (optional):**

Create a file named `.env` in the `frontend` folder:

```env
REACT_APP_API_URL=http://localhost:5000/api
```

5. **Start the frontend:**
```bash
npm start
```

✅ Frontend should open automatically at `http://localhost:3000`

---

## 🎯 For Presentation Day

### On the New Computer:

1. **Install Prerequisites** (if not already installed):
   - Install Node.js from https://nodejs.org/
   - Install MongoDB from https://www.mongodb.com/try/download/community
   - Start MongoDB service

2. **Extract Your Project:**
   ```bash
   # Extract the ZIP file
   cd EventSphere
   ```

3. **Setup & Run Backend** (Terminal 1):
   ```bash
   cd backend
   npm install
   # Create .env file (see Step 2.3 above)
   npm run seed:admin
   npm start
   ```

4. **Setup & Run Frontend** (Terminal 2 - NEW terminal):
   ```bash
   cd frontend
   npm install
   npm start
   ```

5. **Access the Application:**
   - Open browser and go to: `http://localhost:3000`

---

## 👤 Login Credentials

### Admin Account
- **Email:** admin@eventsphere.com
- **Password:** Admin@123

### Create New Users
You can register new users directly from the application:
- Attendees: Register at `/register` with role "attendee"
- Exhibitors: Register at `/register` with role "exhibitor"

---

## 🔧 Troubleshooting

### Port Already in Use

**If port 5000 is busy:**
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID_NUMBER> /F

# Mac/Linux
lsof -i :5000
kill -9 <PID_NUMBER>
```

**If port 3000 is busy:**
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID_NUMBER> /F

# Mac/Linux
lsof -i :3000
kill -9 <PID_NUMBER>
```

### MongoDB Connection Issues

**If MongoDB won't start:**
```bash
# Windows
net start MongoDB

# Mac
brew services start mongodb-community

# Linux
sudo systemctl start mongod
```

**Alternative: Use MongoDB Atlas (Cloud)**
1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free cluster
3. Get connection string
4. Update `MONGODB_URI` in backend `.env` file

### Cannot Install Dependencies

**Clear npm cache and retry:**
```bash
npm cache clean --force
npm install
```

---

## 📁 Project Structure

```
EventSphere/
├── backend/                # Node.js + Express backend
│   ├── src/
│   │   ├── models/        # Database models
│   │   ├── controllers/   # Business logic
│   │   ├── routes/        # API routes
│   │   └── middleware/    # Auth, error handling
│   ├── package.json
│   └── .env              # Backend configuration
│
├── frontend/              # React + TypeScript frontend
│   ├── src/
│   │   ├── components/   # Reusable components
│   │   ├── pages/        # Page components
│   │   ├── services/     # API calls
│   │   └── context/      # Auth context
│   ├── package.json
│   └── .env              # Frontend configuration
│
└── SETUP_GUIDE.md        # This file
```

---

## 🎬 Quick Start Commands (All-in-One)

### Terminal 1 - Backend:
```bash
cd EventSphere/backend
npm install
npm run seed:admin
npm start
```

### Terminal 2 - Frontend:
```bash
cd EventSphere/frontend
npm install
npm start
```

---

## ✅ Verification Checklist

Before your presentation, verify:

- [ ] Node.js is installed (`node --version`)
- [ ] MongoDB is running
- [ ] Backend is running on http://localhost:5000
- [ ] Frontend is running on http://localhost:3000
- [ ] Can login with admin credentials
- [ ] Can create events as admin
- [ ] Can register as attendee
- [ ] Can bookmark sessions

---

## 🌟 Key Features to Demo

1. **Admin Dashboard:**
   - Login as admin
   - Create events
   - Manage applications
   - View registrations

2. **Attendee Features:**
   - Browse events
   - Register for events
   - Bookmark sessions
   - View bookmarked sessions

3. **Exhibitor Features:**
   - Apply for events
   - Select booths
   - View applications

---

## 📞 Emergency Commands

If something goes wrong:

1. **Stop all servers:** Press `Ctrl + C` in both terminals

2. **Complete restart:**
```bash
# Terminal 1
cd backend
npm start

# Terminal 2
cd frontend
npm start
```

3. **Reset database (if needed):**
```bash
cd backend
npm run seed:admin
```

---

## 💡 Tips for Presentation

1. **Before presentation:**
   - Test everything once
   - Keep both terminals visible
   - Have admin credentials ready
   - Prepare sample data

2. **During presentation:**
   - Start backend first, then frontend
   - Use admin account to show admin features
   - Create a new attendee account to show user flow
   - Keep browser DevTools closed unless needed

3. **If internet required:**
   - Make sure MongoDB Atlas connection works
   - Test API calls beforehand

---

## 📝 Important Notes

- **Backend must be running BEFORE frontend**
- **MongoDB must be running BEFORE backend**
- **Keep both terminal windows open during presentation**
- **Default ports: Backend=5000, Frontend=3000**
- **Admin email: admin@eventsphere.com**
- **Admin password: Admin@123**

---

## 🎉 You're Ready!

Good luck with your presentation! 🚀

If you face any issues, check:
1. Are all services running?
2. Are ports 3000 and 5000 free?
3. Is MongoDB connected?
4. Did you create the .env files?

