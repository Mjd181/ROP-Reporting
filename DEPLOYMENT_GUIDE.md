# ROP Reporting System - Complete Deployment Guide

## Table of Contents

1. [System Overview](#system-overview)
2. [Prerequisites](#prerequisites)
3. [Installation Methods](#installation-methods)
4. [Configuration](#configuration)
5. [Deployment Options](#deployment-options)
6. [Monitoring & Maintenance](#monitoring--maintenance)
7. [Troubleshooting](#troubleshooting)
8. [Security Considerations](#security-considerations)
9. [Scaling](#scaling)
10. [Backup & Recovery](#backup--recovery)

## System Overview

The ROP Reporting System is a comprehensive CDR (Call Detail Record) reporting and analytics platform built with:

- **Frontend**: React with TypeScript and Tailwind CSS
- **Backend**: Node.js/Express server
- **Database**: PostgreSQL
- **Process Management**: PM2
- **Containerization**: Docker & Docker Compose
- **Reverse Proxy**: Nginx
- **Monitoring**: Built-in health checks and logging

## Prerequisites

### System Requirements

- **Operating System**: Linux (Ubuntu 18.04+, CentOS 7+, RHEL 7+) or macOS
- **CPU**: 2+ cores recommended
- **Memory**: 4GB+ RAM recommended
- **Storage**: 20GB+ available disk space
- **Network**: Internet access for package installation

### Software Requirements

- **Node.js**: 18.x or higher
- **npm**: 8.x or higher
- **PostgreSQL**: 12.x or higher
- **PM2**: Will be installed automatically
- **Docker**: Optional, for containerized deployment

### Database Requirements

- PostgreSQL server accessible from the application server
- Database user with appropriate permissions
- Database named `datamart` (or as configured)

## Installation Methods

### Method 1: Automated Installation (Recommended)

1. **Download the deployment package**
   ```bash
   # Extract the package
   tar -xzf rop-reporting-system-1.0.0.tar.gz
   cd rop-reporting-system-1.0.0
   ```

2. **Run the installer**
   ```bash
   chmod +x install.sh
   ./install.sh
   ```

3. **Start the application**
   ```bash
   ./start.sh
   ```

### Method 2: Manual Installation

1. **Install dependencies**
   ```bash
   npm run install:all
   ```

2. **Build the application**
   ```bash
   npm run deploy:build
   ```

3. **Start with PM2**
   ```bash
   pm2 start ecosystem.config.js --env production
   ```

### Method 3: Docker Deployment

1. **Start with Docker Compose**
   ```bash
   docker-compose up -d
   ```

2. **Check status**
   ```bash
   docker-compose ps
   docker-compose logs -f
   ```

## Configuration

### Environment Variables

Create a `.env` file in the project root:

```bash
# Application
NODE_ENV=production
PORT=3000
HOST=0.0.0.0

# Database
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=datamart
PG_USER=your_username
PG_PASSWORD=your_password
PG_SSL=false

# Security
ALLOWED_ORIGINS=http://yourdomain.com,http://www.yourdomain.com

# Upload
MAX_FILE_SIZE=100MB
UPLOAD_DIR=./uploads

# Logging
LOG_LEVEL=info
LOG_FILE=./logs/app.log
```

### Database Configuration

1. **Create database and user**
   ```sql
   CREATE DATABASE datamart;
   CREATE USER rop_user WITH PASSWORD 'secure_password';
   GRANT ALL PRIVILEGES ON DATABASE datamart TO rop_user;
   ```

2. **Update database configuration**
   Edit `server/config/database.ts` with your connection details.

### Nginx Configuration

1. **Copy Nginx config**
   ```bash
   sudo cp nginx.conf /etc/nginx/sites-available/rop-reporting
   ```

2. **Enable site**
   ```bash
   sudo ln -s /etc/nginx/sites-available/rop-reporting /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

## Deployment Options

### 1. Single Server Deployment

- **Pros**: Simple setup, cost-effective
- **Cons**: Single point of failure, limited scalability
- **Best for**: Development, testing, small production workloads

### 2. Multi-Server Deployment

- **Load Balancer**: Nginx or HAProxy
- **Application Servers**: Multiple instances behind load balancer
- **Database**: Primary + replica setup
- **Pros**: High availability, better performance
- **Cons**: More complex, higher cost
- **Best for**: Production environments with high traffic

### 3. Containerized Deployment

- **Docker**: Individual containers for each service
- **Docker Compose**: Multi-container orchestration
- **Kubernetes**: Advanced container orchestration
- **Pros**: Consistent environments, easy scaling
- **Cons**: Learning curve, resource overhead
- **Best for**: DevOps teams, cloud deployments

## Monitoring & Maintenance

### Health Checks

The system includes built-in health checks accessible at:

- **Simple health**: `GET /health`
- **Detailed health**: `GET /health/detailed`
- **System metrics**: `GET /health/system`

### Logging

- **Application logs**: `pm2 logs rop-reporting`
- **System logs**: Check system log directory
- **Nginx logs**: `/var/log/nginx/`
- **Database logs**: PostgreSQL log directory

### Performance Monitoring

```bash
# PM2 monitoring
pm2 monit

# System resources
htop
iotop

# Database performance
pg_stat_statements
```

### Regular Maintenance

1. **Log rotation**: Configure logrotate for application logs
2. **Database maintenance**: Regular VACUUM and ANALYZE
3. **Security updates**: Keep system packages updated
4. **Backup verification**: Test backup restoration procedures

## Troubleshooting

### Common Issues

#### Application Won't Start

1. **Check PM2 status**
   ```bash
   pm2 status
   pm2 logs rop-reporting
   ```

2. **Check port availability**
   ```bash
   netstat -tlnp | grep :3000
   lsof -i :3000
   ```

3. **Check dependencies**
   ```bash
   npm list --depth=0
   ```

#### Database Connection Issues

1. **Test database connectivity**
   ```bash
   psql -h localhost -U username -d datamart
   ```

2. **Check firewall settings**
   ```bash
   sudo ufw status
   sudo iptables -L
   ```

3. **Verify PostgreSQL service**
   ```bash
   sudo systemctl status postgresql
   ```

#### Performance Issues

1. **Check system resources**
   ```bash
   top
   free -h
   df -h
   ```

2. **Monitor database performance**
   ```bash
   # Check slow queries
   tail -f /var/log/postgresql/postgresql-*.log | grep "duration:"
   ```

3. **Review application logs for errors**
   ```bash
   pm2 logs rop-reporting --lines 100
   ```

### Debug Mode

Enable debug logging by setting:

```bash
export DEBUG=*
export LOG_LEVEL=debug
```

## Security Considerations

### Network Security

1. **Firewall configuration**
   ```bash
   # Allow only necessary ports
   sudo ufw allow 22/tcp    # SSH
   sudo ufw allow 80/tcp    # HTTP
   sudo ufw allow 443/tcp   # HTTPS
   sudo ufw allow 3000/tcp  # Application (if not behind proxy)
   ```

2. **Reverse proxy**: Use Nginx to hide application server
3. **SSL/TLS**: Configure HTTPS with Let's Encrypt or commercial certificates

### Application Security

1. **Environment variables**: Never commit secrets to version control
2. **Input validation**: All user inputs are validated
3. **File uploads**: Restricted file types and size limits
4. **Rate limiting**: Configured to prevent abuse

### Database Security

1. **User permissions**: Minimal required privileges
2. **Connection encryption**: Use SSL for database connections
3. **Network access**: Restrict database access to application servers only

## Scaling

### Vertical Scaling

- **Increase server resources**: More CPU, RAM, storage
- **Database optimization**: Query optimization, indexing
- **Application tuning**: Node.js memory limits, connection pooling

### Horizontal Scaling

1. **Load balancer setup**
   ```nginx
   upstream app_servers {
       server 192.168.1.10:3000;
       server 192.168.1.11:3000;
       server 192.168.1.12:3000;
   }
   ```

2. **Database scaling**
   - Read replicas for read-heavy workloads
   - Connection pooling
   - Query optimization

3. **Session management**
   - Redis for session storage
   - Sticky sessions if needed

### Auto-scaling

- **Cloud platforms**: AWS Auto Scaling, Google Cloud Autoscaler
- **Container orchestration**: Kubernetes HPA, Docker Swarm
- **Monitoring**: Set up alerts for resource utilization

## Backup & Recovery

### Database Backup

1. **Automated backups**
   ```bash
   # Create backup script
   #!/bin/bash
   BACKUP_DIR="/backups/postgresql"
   DATE=$(date +%Y%m%d_%H%M%S)
   pg_dump -h localhost -U username datamart > $BACKUP_DIR/datamart_$DATE.sql
   
   # Add to crontab
   0 2 * * * /path/to/backup_script.sh
   ```

2. **Point-in-time recovery**: Enable WAL archiving
3. **Backup verification**: Regular restore tests

### Application Backup

1. **Configuration files**: Version control
2. **Uploaded files**: Regular backup of uploads directory
3. **Logs**: Archive old logs

### Disaster Recovery

1. **Recovery procedures**: Document step-by-step recovery process
2. **Testing**: Regular disaster recovery drills
3. **Offsite backups**: Store backups in different locations
4. **Recovery time objectives**: Define acceptable downtime

## Support & Resources

### Documentation

- **README.md**: Quick start guide
- **DEPLOYMENT.md**: Detailed deployment instructions
- **API documentation**: Available at `/api/docs` when running

### Monitoring Tools

- **PM2**: Process management and monitoring
- **Built-in health checks**: Application health monitoring
- **System monitoring**: OS-level resource monitoring

### Getting Help

1. **Check logs first**: Most issues can be resolved by examining logs
2. **Review configuration**: Verify all settings are correct
3. **Test connectivity**: Ensure network and database connectivity
4. **Check system resources**: Verify adequate CPU, memory, and disk space

### Maintenance Schedule

- **Daily**: Check application status and logs
- **Weekly**: Review performance metrics and error logs
- **Monthly**: Security updates and system maintenance
- **Quarterly**: Full system review and optimization

---

## Quick Reference Commands

```bash
# Start application
./start.sh

# Stop application
./stop.sh

# Restart application
./restart.sh

# Check status
./status.sh

# View logs
pm2 logs rop-reporting

# Monitor resources
pm2 monit

# Health check
curl http://localhost:3000/health

# Update application
git pull
npm run deploy:build
pm2 restart rop-reporting
```

This deployment guide provides comprehensive information for deploying and maintaining the ROP Reporting System in various environments. Follow the sections relevant to your deployment scenario and refer to the troubleshooting section if you encounter issues.
