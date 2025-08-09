#!/bin/bash

# ROP Reporting System - Server Installation Script
# This script automates the installation and setup of the ROP Reporting System

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
APP_NAME="rop-reporting"
APP_VERSION="1.0.0"
NODE_VERSION="18"
PM2_VERSION="latest"

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}  ROP Reporting System Installer${NC}"
echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}Version: ${APP_VERSION}${NC}"
echo ""

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running as root
if [[ $EUID -eq 0 ]]; then
   print_error "This script should not be run as root"
   exit 1
fi

# Check system requirements
print_status "Checking system requirements..."

# Check OS
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    OS="linux"
elif [[ "$OSTYPE" == "darwin"* ]]; then
    OS="macos"
else
    print_error "Unsupported operating system: $OSTYPE"
    exit 1
fi

print_status "Operating System: $OS"

# Check Node.js
if ! command -v node &> /dev/null; then
    print_warning "Node.js not found. Installing Node.js $NODE_VERSION..."
    
    if [[ "$OS" == "linux" ]]; then
        # Install Node.js on Linux
        curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | sudo -E bash -
        sudo apt-get install -y nodejs
    elif [[ "$OS" == "macos" ]]; then
        # Install Node.js on macOS
        if command -v brew &> /dev/null; then
            brew install node@${NODE_VERSION}
        else
            print_error "Homebrew not found. Please install Homebrew first: https://brew.sh/"
            exit 1
        fi
    fi
else
    NODE_CURRENT_VERSION=$(node --version)
    print_status "Node.js found: $NODE_CURRENT_VERSION"
fi

# Check npm
if ! command -v npm &> /dev/null; then
    print_error "npm not found. Please install npm first."
    exit 1
fi

NPM_VERSION=$(npm --version)
print_status "npm found: $NPM_VERSION"

# Check PM2
if ! command -v pm2 &> /dev/null; then
    print_status "Installing PM2 process manager..."
    npm install -g pm2@${PM2_VERSION}
else
    PM2_VERSION_CURRENT=$(pm2 --version)
    print_status "PM2 found: $PM2_VERSION_CURRENT"
fi

# Check Docker (optional)
if command -v docker &> /dev/null; then
    DOCKER_VERSION=$(docker --version)
    print_status "Docker found: $DOCKER_VERSION"
    DOCKER_AVAILABLE=true
else
    print_warning "Docker not found. Container deployment will not be available."
    DOCKER_AVAILABLE=false
fi

# Check Docker Compose (optional)
if command -v docker-compose &> /dev/null; then
    DOCKER_COMPOSE_VERSION=$(docker-compose --version)
    print_status "Docker Compose found: $DOCKER_COMPOSE_VERSION"
    DOCKER_COMPOSE_AVAILABLE=true
else
    print_warning "Docker Compose not found. Container deployment will not be available."
    DOCKER_COMPOSE_AVAILABLE=false
fi

echo ""
print_status "System requirements check completed!"

# Create necessary directories
print_status "Creating application directories..."
mkdir -p logs
mkdir -p uploads
mkdir -p config
mkdir -p data

# Set permissions
chmod 755 logs uploads config data

# Install dependencies
print_status "Installing application dependencies..."
npm run install:all

# Build the application
print_status "Building the application..."
npm run deploy:build

# Create environment file if it doesn't exist
if [ ! -f .env ]; then
    print_status "Creating environment configuration file..."
    cp env.example .env
    print_warning "Please edit .env file with your database credentials and other settings"
fi

# Create systemd service file (Linux only)
if [[ "$OS" == "linux" ]]; then
    print_status "Creating systemd service file..."
    
    sudo tee /etc/systemd/system/${APP_NAME}.service > /dev/null <<EOF
[Unit]
Description=ROP Reporting System
After=network.target

[Service]
Type=forking
User=$USER
WorkingDirectory=$(pwd)
ExecStart=/usr/bin/pm2 start ecosystem.config.js --env production
ExecReload=/usr/bin/pm2 reload ecosystem.config.js --env production
ExecStop=/usr/bin/pm2 stop ecosystem.config.js
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

    # Reload systemd and enable service
    sudo systemctl daemon-reload
    sudo systemctl enable ${APP_NAME}.service
    
    print_status "Systemd service created and enabled"
    print_status "Use 'sudo systemctl start ${APP_NAME}' to start the service"
    print_status "Use 'sudo systemctl status ${APP_NAME}' to check service status"
fi

# Create startup script
print_status "Creating startup script..."
cat > start.sh << 'EOF'
#!/bin/bash
# ROP Reporting System Startup Script

echo "Starting ROP Reporting System..."

# Check if PM2 is running
if ! pm2 ping > /dev/null 2>&1; then
    echo "Starting PM2..."
    pm2 start ecosystem.config.js --env production
else
    echo "PM2 is already running"
fi

# Start the application
pm2 start ecosystem.config.js --env production

echo "ROP Reporting System started successfully!"
echo "Check status with: pm2 status"
echo "View logs with: pm2 logs rop-reporting"
EOF

chmod +x start.sh

# Create stop script
print_status "Creating stop script..."
cat > stop.sh << 'EOF'
#!/bin/bash
# ROP Reporting System Stop Script

echo "Stopping ROP Reporting System..."

# Stop the application
pm2 stop rop-reporting

echo "ROP Reporting System stopped successfully!"
EOF

chmod +x stop.sh

# Create restart script
print_status "Creating restart script..."
cat > restart.sh << 'EOF'
#!/bin/bash
# ROP Reporting System Restart Script

echo "Restarting ROP Reporting System..."

# Restart the application
pm2 restart rop-reporting

echo "ROP Reporting System restarted successfully!"
EOF

chmod +x restart.sh

# Create status script
print_status "Creating status script..."
cat > status.sh << 'EOF'
#!/bin/bash
# ROP Reporting System Status Script

echo "ROP Reporting System Status:"
echo "=============================="

# Check PM2 status
pm2 status

echo ""
echo "Application Logs (last 50 lines):"
echo "================================"
pm2 logs rop-reporting --lines 50
EOF

chmod +x status.sh

# Create uninstall script
print_status "Creating uninstall script..."
cat > uninstall.sh << 'EOF'
#!/bin/bash
# ROP Reporting System Uninstall Script

echo "Uninstalling ROP Reporting System..."

# Stop and delete PM2 processes
pm2 stop rop-reporting
pm2 delete rop-reporting

# Remove systemd service (Linux only)
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    sudo systemctl stop rop-reporting
    sudo systemctl disable rop-reporting
    sudo rm /etc/systemd/system/rop-reporting.service
    sudo systemctl daemon-reload
fi

# Remove application files
echo "Removing application files..."
rm -rf logs/*
rm -rf uploads/*
rm -rf build
rm -f start.sh stop.sh restart.sh status.sh uninstall.sh

echo "ROP Reporting System uninstalled successfully!"
EOF

chmod +x uninstall.sh

# Create deployment guide
print_status "Creating deployment documentation..."
cat > DEPLOYMENT.md << 'EOF'
# ROP Reporting System - Deployment Guide

## Quick Start

1. **Start the application:**
   ```bash
   ./start.sh
   ```

2. **Stop the application:**
   ```bash
   ./stop.sh
   ```

3. **Restart the application:**
   ```bash
   ./restart.sh
   ```

4. **Check status:**
   ```bash
   ./status.sh
   ```

## Manual PM2 Commands

- Start: `pm2 start ecosystem.config.js --env production`
- Stop: `pm2 stop rop-reporting`
- Restart: `pm2 restart rop-reporting`
- Status: `pm2 status`
- Logs: `pm2 logs rop-reporting`

## Systemd Service (Linux)

If you created a systemd service:
- Start: `sudo systemctl start rop-reporting`
- Stop: `sudo systemctl stop rop-reporting`
- Status: `sudo systemctl status rop-reporting`
- Enable: `sudo systemctl enable rop-reporting`

## Docker Deployment

If Docker is available:
```bash
# Build and start with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## Configuration

1. Edit `.env` file with your database credentials
2. Configure database connection in `server/config/database.ts`
3. Set up Nginx reverse proxy if needed

## Monitoring

- Application logs: `pm2 logs rop-reporting`
- System logs: Check your system's log directory
- PM2 monitoring: `pm2 monit`

## Troubleshooting

1. Check PM2 status: `pm2 status`
2. View application logs: `pm2 logs rop-reporting`
3. Check system resources: `pm2 monit`
4. Restart if needed: `pm2 restart rop-reporting`

## Support

For issues, check:
1. Application logs
2. System logs
3. Database connectivity
4. Port availability
EOF

echo ""
echo -e "${GREEN}================================${NC}"
echo -e "${GREEN}  Installation Completed!${NC}"
echo -e "${GREEN}================================${NC}"
echo ""
print_status "Your ROP Reporting System is now ready for deployment!"
echo ""
print_status "Next steps:"
echo "1. Edit .env file with your database credentials"
echo "2. Run './start.sh' to start the application"
echo "3. Access the application at http://localhost:3000"
echo ""
print_status "Available scripts:"
echo "- start.sh    - Start the application"
echo "- stop.sh     - Stop the application"
echo "- restart.sh  - Restart the application"
echo "- status.sh   - Check application status"
echo "- uninstall.sh - Remove the application"
echo ""
print_status "For detailed deployment information, see DEPLOYMENT.md"
echo ""

if [[ "$DOCKER_AVAILABLE" == true && "$DOCKER_COMPOSE_AVAILABLE" == true ]]; then
    print_status "Docker deployment is also available:"
    echo "Run 'docker-compose up -d' to start with containers"
fi
