namespace headeritem.capm;

using {
    cuid,
    managed
} from '@sap/cds/common';

entity Header : managed {

    key ID              : String(10);
        vendorName      : String(50);
        status          : Association to StatusT;
        priority        : String(20);
        overallComments : String(500);

        items           : Composition of many Item
                              on items.header = $self;

        logs            : Association to many Log
                              on logs.header = $self;
        vendor          : Composition of one Vendor
                              on vendor.header = $self;

        attachments     : Composition of many Attachment
                              on attachments.header = $self;
                              
        prItems         : Composition of many PRItem
                              on prItems.header = $self;
}

entity Item : cuid {

    header      : Association to Header;
    description : String(200);
    quantity    : Integer;
    amount      : Decimal(10, 2);
    currency    : String(10);
    itemStatus  : String(20);
}

entity Log : cuid {

    header        : Association to Header;
    action        : String(30);
    userID        : String(100);
    comments      : String(500);
    approvalLevel : String(20);
    timestamp     : Timestamp;
}

entity StatusT {
    key ID         : String;
        statusText : String;
}

entity DescriptionVH {
    key code : String(50);
        text : String(100);
}

entity Vendor : cuid {

    header        : Association to Header;
    vendorAddress : String(200);
    contactNumber : String(20);
    supplierType  : String(20);
    country       : String(50);
}

entity Attachment : cuid {

    header    : Association to Header;
    fileName  : String(100);
    mediaType : String(500);
    content   : LargeBinary;
}

entity PRItem : cuid {

    header         : Association to Header;

    fpalCode       : Integer;
    fpalDesc       : String(200);

    prNumber       : String(10);
    itemNumber     : String(10);
    materialNumber : String(50);

    quantity       : Integer;
}
