# Database Setup Guide

## วิธีแก้ไขปัญหา PostgreSQL Connection

### 1. ตรวจสอบ PostgreSQL Service

```bash
# Windows - ตรวจสอบ service
services.msc
# หา "postgresql" และตรวจสอบว่า running

# หรือใช้ command line
sc query postgresql-x64-14
```

### 2. Reset PostgreSQL Password

#### วิธีที่ 1: ใช้ pgAdmin
1. เปิด pgAdmin
2. เชื่อมต่อกับ server
3. Right-click "postgres" user → Properties
4. ตั้ง password ใหม่

#### วิธีที่ 2: ใช้ Command Line
```bash
# เข้า psql ด้วย user ที่มีสิทธิ์
psql -U postgres

# เปลี่ยน password
ALTER USER postgres PASSWORD 'postgres';

# หรือสร้าง user ใหม่
CREATE USER cps_user WITH PASSWORD 'cps_password';
GRANT ALL PRIVILEGES ON DATABASE cps TO cps_user;
```

### 3. สร้าง Database

```sql
-- เชื่อมต่อ psql
psql -U postgres

-- สร้าง database
CREATE DATABASE cps;

-- ตรวจสอบ
\l
```

### 4. ทดสอบการเชื่อมต่อ

```bash
# ทดสอบเชื่อมต่อ
psql -h localhost -p 5432 -U postgres -d cps

# ถ้าเชื่อมต่อได้ จะเห็น prompt
cps=#
```

## ตัวเลือกอื่น ๆ

### ใช้ Docker PostgreSQL (แนะนำ)

```bash
# รัน PostgreSQL ใน Docker
docker run --name postgres-cps \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=cps \
  -p 5432:5432 \
  -d postgres:15

# ตรวจสอบ
docker ps
```

### ใช้ SQLite สำหรับ Development

แก้ไข `backend/src/database/database.module.ts`:

```typescript
// เปลี่ยนจาก postgres เป็น sqlite
type: 'sqlite',
database: 'cps.db',
// ลบ host, port, username, password
```