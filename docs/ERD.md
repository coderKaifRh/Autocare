# Entity Relationship Diagram — AutoCare Pro

This diagram describes all 9 SQLite / Prisma models in `prisma/schema.prisma`.

```mermaid
erDiagram
    User ||--o{ JobCard : "assigned as mechanic"
    Customer ||--o{ Vehicle : "owns"
    Customer ||--o{ JobCard : "places"
    Customer ||--o{ NotificationLog : "receives"
    Vehicle ||--o{ JobCard : "serviced in"
    Bay ||--o{ JobCard : "hosts"
    JobCard ||--o{ JobLineItem : "contains"
    JobCard ||--o{ NotificationLog : "triggers"
    Part ||--o{ JobLineItem : "used in"

    User {
        string id PK
        string name
        string email UK
        string passwordHash
        string role
        string specialty
        boolean active
    }

    Customer {
        string id PK
        string name
        string phone
        boolean whatsappOptIn
        boolean smsOptIn
        string email
    }

    Vehicle {
        string id PK
        string customerId FK
        string plateNumber UK
        string vin
        string make
        string model
        int year
        int mileage
        datetime nextServiceDate
    }

    Bay {
        string id PK
        string name UK
        string type
        boolean isActive
    }

    Part {
        string id PK
        string sku UK
        string name
        string category
        int quantityInStock
        int minStockLevel
        float costPrice
        float sellPrice
    }

    JobCard {
        string id PK
        string jobNumber UK
        string customerId FK
        string vehicleId FK
        string mechanicId FK
        string bayId FK
        string status
        string priority
        float taxRate
        float discountAmount
        string paymentStatus
        float paidAmount
    }

    JobLineItem {
        string id PK
        string jobCardId FK
        string type
        string partId FK
        string description
        float quantity
        float unitPrice
        float totalPrice
        boolean deductedFromStock
    }

    NotificationLog {
        string id PK
        string jobCardId FK
        string customerId FK
        string channel
        string recipientPhone
        string templateType
        string messageBody
        string status
    }

    WorkshopSettings {
        string id PK
        string shopName
        string shopPhone
        string shopAddress
        string currencySymbol
        float defaultTaxRate
        float laborHourlyRate
        boolean autoNotifyReady
    }
```
