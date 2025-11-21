#!/bin/bash

echo "================================================"
echo "🚀 Rekber SaaS Platform - Quick Start Script"
echo "================================================"
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if running from correct directory
if [ ! -d "rekber-backend" ] || [ ! -d "Frontend" ]; then
    echo -e "${RED}Error: Please run this script from the project root directory${NC}"
    echo "Directory structure should be:"
    echo "  ├── rekber-backend/"
    echo "  ├── Frontend/"
    echo "  └── start.sh (this script)"
    exit 1
fi

# Check Node.js
echo "📦 Checking Node.js..."
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js not found!${NC}"
    echo "Please install Node.js v16+ from https://nodejs.org"
    exit 1
fi
echo -e "${GREEN}✅ Node.js $(node -v) found${NC}"
echo ""

# Check npm
echo "📦 Checking npm..."
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm not found!${NC}"
    exit 1
fi
echo -e "${GREEN}✅ npm $(npm -v) found${NC}"
echo ""

# Check MySQL
echo "🗄️  Checking MySQL..."
if ! command -v mysql &> /dev/null; then
    echo -e "${YELLOW}⚠️  MySQL command not found${NC}"
    echo "Make sure MySQL is installed and running"
else
    echo -e "${GREEN}✅ MySQL found${NC}"
fi
echo ""

# Ask for MySQL password
read -sp "🔑 Enter MySQL root password (press Enter if none): " MYSQL_PASSWORD
echo ""
echo ""

# Test MySQL connection
echo "🔍 Testing MySQL connection..."
if [ -z "$MYSQL_PASSWORD" ]; then
    mysql -u root -e "SELECT 1;" &> /dev/null
else
    mysql -u root -p"$MYSQL_PASSWORD" -e "SELECT 1;" &> /dev/null
fi

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Cannot connect to MySQL${NC}"
    echo "Please check your MySQL installation and password"
    exit 1
fi
echo -e "${GREEN}✅ MySQL connection successful${NC}"
echo ""

# Import database
echo "📊 Setting up database..."
if [ -f "init.sql" ]; then
    if [ -z "$MYSQL_PASSWORD" ]; then
        mysql -u root < init.sql
    else
        mysql -u root -p"$MYSQL_PASSWORD" < init.sql
    fi
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Database imported successfully${NC}"
    else
        echo -e "${RED}❌ Database import failed${NC}"
        exit 1
    fi
else
    echo -e "${YELLOW}⚠️  init.sql not found, skipping database import${NC}"
fi
echo ""

# Update backend .env with MySQL password
if [ -n "$MYSQL_PASSWORD" ]; then
    echo "🔧 Updating backend configuration..."
    sed -i.bak "s/^DB_PASSWORD=.*/DB_PASSWORD=$MYSQL_PASSWORD/" rekber-backend/.env
    echo -e "${GREEN}✅ Backend .env updated${NC}"
fi
echo ""

# Install Backend Dependencies
echo "📦 Installing backend dependencies..."
cd rekber-backend
if npm install --silent; then
    echo -e "${GREEN}✅ Backend dependencies installed${NC}"
else
    echo -e "${RED}❌ Backend installation failed${NC}"
    exit 1
fi
cd ..
echo ""

# Install Frontend Dependencies
echo "📦 Installing frontend dependencies..."
cd Frontend
if npm install --silent; then
    echo -e "${GREEN}✅ Frontend dependencies installed${NC}"
else
    echo -e "${RED}❌ Frontend installation failed${NC}"
    exit 1
fi
cd ..
echo ""

echo "================================================"
echo -e "${GREEN}✅ Installation Complete!${NC}"
echo "================================================"
echo ""
echo "🚀 Starting servers..."
echo ""
echo "📡 Backend will run on: http://localhost:3000"
echo "🌐 Frontend will run on: http://localhost:3001"
echo ""
echo "Default admin credentials:"
echo "  Username: bhara"
echo "  Password: password123"
echo ""
echo "Press Ctrl+C to stop servers"
echo ""
echo "================================================"
echo ""

# Create a new script to run both servers
cat > run-servers.sh << 'EOF'
#!/bin/bash
trap 'kill 0' EXIT

echo "Starting Backend..."
cd rekber-backend && npm run dev &

sleep 3

echo "Starting Frontend..."
cd Frontend && npm run dev &

wait
EOF

chmod +x run-servers.sh

# Run servers
./run-servers.sh
