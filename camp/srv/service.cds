using {headeritem.capm as db} from '../db/schema';

service CatalogService {

    entity Headers as
    projection on db.Header {
        *,
        status.statusText as statusDesc
    };

entity Items         as projection on db.Item;
entity PRItems       as projection on db.PRItem;   
entity Logs          as projection on db.Log;
entity StatusT       as projection on db.StatusT;
entity DescriptionVH as projection on db.DescriptionVH;
entity Vendors       as projection on db.Vendor;
entity Attachments   as projection on db.Attachment;

    action submitHeader(ID: String)                  returns String;

    type HeaderPayload {
        data : String;
    }

    type WorkflowPayload {
        ID       : String;
        comments : String;
        status   : String;
    }

    action saveHeader(payload: HeaderPayload)        returns String;
    action triggerWorkflow(payload: WorkflowPayload) returns String;
}

// -------------------- Capabilities --------------------

annotate CatalogService.Headers with @Capabilities.InsertRestrictions: {Insertable: true};

annotate CatalogService.Headers with @Capabilities.UpdateRestrictions: {Updatable: true};

annotate CatalogService.Headers with @Capabilities.DeleteRestrictions: {Deletable: true};

// -------------------- UI Controls --------------------

annotate CatalogService.Headers with @UI.CreateHidden: false;
annotate CatalogService.Headers with @UI.UpdateHidden: false;
annotate CatalogService.Headers with @UI.DeleteHidden: false;

// -------------------- List Report --------------------

annotate CatalogService.Headers with @UI.LineItem: [
    {
        $Type: 'UI.DataField',
        Value: ID
    },
    {
        $Type: 'UI.DataField',
        Value: vendorName
    },
    {
        $Type: 'UI.DataField',
        Value: statusDesc
    }
];

annotate CatalogService.Items with {

    description @(
        Common.ValueList   : {
            CollectionPath: 'DescriptionVH',
            Parameters    : [
                {
                    $Type            : 'Common.ValueListParameterInOut',
                    LocalDataProperty: description,
                    ValueListProperty: 'code'
                },
                {
                    $Type            : 'Common.ValueListParameterDisplayOnly',
                    ValueListProperty: 'text'
                }
            ]
        },
        Common.Label       : 'Description',
        Common.FieldControl: #Mandatory
    );

};

annotate CatalogService.DescriptionVH with {
    code @Common.Text: text;
};

annotate CatalogService.DescriptionVH with @Search.searchable: true;
