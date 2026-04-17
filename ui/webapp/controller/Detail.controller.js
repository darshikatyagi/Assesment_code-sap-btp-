sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/ui/model/json/JSONModel"
], function (Controller, MessageToast, MessageBox, JSONModel) {
    "use strict";

    return Controller.extend("project1.controller.Detail", {

        onInit: function () {

            this._oRouter = this.getOwnerComponent().getRouter();
            this._oRouter.getRoute("RouteDetail")
                .attachPatternMatched(this._onObjectMatched, this);

            var oVHModel = new sap.ui.model.json.JSONModel();

            oVHModel.loadData("/odata/v4/catalog/DescriptionVH");

            oVHModel.attachRequestCompleted(function () {
                console.log("VH DATA:", oVHModel.getData());
            });

            this.getView().setModel(oVHModel, "vh");
        },
        onValueHelp: function (oEvent) {

            this._oInput = oEvent.getSource();

            if (!this._oVHDialog) {
                this._oVHDialog = sap.ui.xmlfragment(
                    this.getView().getId(),
                    "project1.fragment.DescriptionVH",
                    this
                );
                this.getView().addDependent(this._oVHDialog);
            }

            this._oVHDialog.open();
        },
        onVHSelect: function (oEvent) {

            var oItem = oEvent.getParameter("listItem");

            var sValue = oItem.getTitle();

            this._oInput.setValue(sValue);

            this._oVHDialog.close();
        },
        onVHClose: function () {
            this._oVHDialog.close();
        },
        _onObjectMatched: function (oEvent) {
            var sID = oEvent.getParameter("arguments").ID;
            this._sCurrentID = sID;

            if (sID === "new") {
                this._initCreateMode();
            } else {
                this._loadData(sID);
            }
        },

        _initCreateMode: function () {
            var oData = {
                Mode: "Edit",
                Header: {
                    ID: null,
                    vendorName: "",
                    status_ID: "01",
                    statusDesc: "Draft",
                    overallComments: "",

                    vendor: {
                        vendorAddress: "",
                        contactNumber: "",
                        supplierType: "",
                        country: ""
                    }
                },
                Items: [],
                attachments: [],
                prItems: [],
            };
            var oModel = this.getOwnerComponent().getModel("appModel");
            oModel.setData(oData);
        },

        _loadData: function (sID) {
            var oODataModel = this.getOwnerComponent().getModel();
            var oView = this.getView();
            var oAppModel = this.getOwnerComponent().getModel("appModel");

            oView.setBusy(true);

            oODataModel.read("/Headers('" + sID + "')", {
                urlParameters: {
                    "$expand": "items,vendor,attachments,prItems"
                },
                success: function (oData) {

                    var aItems = [];

                    if (oData.items) {
                        if (oData.items.results) {
                            aItems = oData.items.results;
                        } else if (Array.isArray(oData.items)) {
                            aItems = oData.items;
                        } else {
                            aItems = [oData.items];
                        }
                    }
                    var aMappedItems = aItems.map(function (i) {
                        return {
                            ID: i.ID,
                            description: i.description,
                            quantity: i.quantity,
                            amount: i.amount,
                            currency: i.currency,
                            itemStatus: i.itemStatus
                        };
                    });
                    var aPRItems = [];

                    if (oData.prItems) {
                        if (oData.prItems.results) {
                            aPRItems = oData.prItems.results;
                        } else if (Array.isArray(oData.prItems)) {
                            aPRItems = oData.prItems;
                        } else {
                            aPRItems = [oData.prItems];
                        }
                    }
                    var oJson = {
                        Mode: "Display",

                        Header: {
                            ID: oData.ID,
                            vendorName: oData.vendorName,
                            status_ID: oData.status_ID,
                            statusDesc: oData.statusDesc,
                            overallComments: oData.overallComments,
                            vendor: oData.vendor || {}
                        },

                        Items: aMappedItems,
                        attachments: oData.attachments || [],
                        prItems: aPRItems
                    };
                    oAppModel.setData(oJson);
                    oView.setBusy(false);

                }.bind(this),

                error: function (oError) {
                    oView.setBusy(false);
                    console.error(oError);
                    MessageBox.error("Failed to load data");
                }
            });
        },
        onCreateButtonPress: function () {
            const oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            oRouter.navTo("RouteDetail", { ID: "new" });
        },

        onAddItem: function () {
            var oModel = this.getOwnerComponent().getModel("appModel");
            var aItems = oModel.getProperty("/Items") || [];

            aItems.push({
                description: "",
                quantity: 0,
                amount: 0,
                currency: "",
                itemStatus: ""
            });

            oModel.setProperty("/Items", aItems);
            MessageToast.show("Item added");
        },

        onDeleteItem: function () {
            var oTable = this.byId("itemTable");
            var oModel = this.getOwnerComponent().getModel("appModel");
            var aSelected = oTable.getSelectedItems();

            if (aSelected.length === 0) {
                MessageToast.show("Select at least one item");
                return;
            }

            var aItems = oModel.getProperty("/Items");
            var aIndexes = aSelected.map(function (item) {
                return oTable.indexOfItem(item);
            });

            aIndexes.sort(function (a, b) { return b - a; })
                .forEach(function (i) {
                    aItems.splice(i, 1);
                });

            oModel.setProperty("/Items", aItems);
            MessageToast.show("Item(s) deleted");
        },



        onNumberInputLiveChange: function (oEvent) {
            var oInput = oEvent.getSource();
            var sValue = oEvent.getParameter("value");

            var sCleanValue = sValue.replace(/[^0-9.]/g, "");
            var aParts = sCleanValue.split(".");

            if (aParts.length > 2) {
                sCleanValue = aParts[0] + "." + aParts[1];
            }

            oInput.setValue(sCleanValue);
            oInput.setValueState(sCleanValue === sValue ? "None" : "Error");
        },

        onCancel: function () {
            this.getOwnerComponent().getRouter().navTo("RouteView1");
        },

        onEdit: function () {
            this.getView().getModel("appModel").setProperty("/Mode", "Edit");
        },

        onSaveDraft: function () {
            debugger

            var oModel = this.getOwnerComponent().getModel("appModel");
            var aItems = oModel.getProperty("/Items") || [];

            if (!aItems.length) {
                MessageBox.error("Add at least one item before saving draft");
                return;
            }
            MessageBox.confirm("Do you want to save this as Draft?", {
                onClose: function (sAction) {

                    if (sAction === MessageBox.Action.OK) {

                        this._updateHeader("01");
                    }

                }.bind(this)
            });
        },

        onSubmit: function () {
            var oModel = this.getOwnerComponent().getModel("appModel");
            var aItems = oModel.getProperty("/Items") || [];
            var oHeader = oModel.getProperty("/Header");

            if (!aItems.length) {
                MessageBox.error("Add at least one item before submitting");
                return;
            }

            if (!oHeader.ID || oHeader.ID === "" || oHeader.ID === "new") {
                MessageBox.warning("First save the data, then submit");
                return;
            }
            MessageBox.confirm("Are you sure you want to submit? Editing will be Disabled.", {
                onClose: function (sAction) {
                    if (sAction === MessageBox.Action.OK) {
                        this._updateHeader("02");   // call first
                    }
                }.bind(this)
            });
        },



        _updateHeader: async function (sStatus) {
            const oView = this.getView();
            const oAppModel = oView.getModel("appModel");
            const oHeader = oAppModel.getProperty("/Header");
            let aItems = oAppModel.getProperty("/Items");

            if (!aItems) {
                aItems = [];
            } else if (!Array.isArray(aItems)) {
                aItems = [aItems];
            }
            const oModel = this.getOwnerComponent().getModel();

            if (!oHeader.vendorName) {
                sap.m.MessageBox.error("Vendor Name is required");
                return;
            }

            if (!oHeader.vendor || !oHeader.vendor.vendorAddress) {
                sap.m.MessageBox.error("Vendor details required");
                return;
            }
            if (aItems.length === 0) {
                sap.m.MessageBox.error("Add at least one item before saving");
                return;
            }
            let aAttachments = oAppModel.getProperty("/attachments");

            if (!aAttachments) {
                aAttachments = [];
            } else if (!Array.isArray(aAttachments)) {
                aAttachments = [aAttachments];
            }

            if (aAttachments.length === 0) {
                sap.m.MessageBox.error("Attachment is mandatory");
                return;
            }

            for (let item of aItems) {
                if (!item.description || !item.quantity) {
                    sap.m.MessageBox.error("Fill all item details properly");
                    return;
                }
            }
            let aPRItems = oAppModel.getProperty("/prItems");

            if (!aPRItems) {
                aPRItems = [];
            } else if (!Array.isArray(aPRItems)) {
                aPRItems = [aPRItems];
            }

            if (aPRItems.length === 0) {
                sap.m.MessageBox.error("Add at least one PR item");
                return;
            }

            for (let pr of aPRItems) {
                if (!pr.fpalCode || isNaN(pr.fpalCode)) {
                    sap.m.MessageBox.error("FPAL Code must be a number");
                    return;
                }

                if (!pr.fpalDesc) {
                    sap.m.MessageBox.error("FPAL Description is required");
                    return;
                }
                if (!/^[A-Za-z\s]+$/.test(pr.fpalDesc)) {
                    sap.m.MessageBox.error("FPAL Description should contain only letters");
                    return;
                }
            }
            oView.setBusy(true);

            const payload = {
                overallComments: oHeader.overallComments,
                vendorName: oHeader.vendorName,
                status_ID: sStatus,

                vendor: oHeader.vendor,

                attachments: aAttachments.map(a => ({
                    fileName: a.fileName,
                    mediaType: a.mediaType,
                    content: a.content  
                })),

                items: aItems.map(item => ({
                    description: item.description,
                    quantity: item.quantity,
                    amount: item.amount,
                    currency: item.currency,
                    itemStatus: item.itemStatus
                })),

                prItems: aPRItems.map(pr => ({
                    fpalCode: pr.fpalCode,
                    fpalDesc: pr.fpalDesc,
                    prNumber: pr.prNumber || oHeader.ID,
                    itemNumber: pr.itemNumber,
                    materialNumber: pr.materialNumber,
                    quantity: pr.quantity
                }))
            };
            try {
                if (!oHeader.ID) {

                    const oData = await new Promise((resolve, reject) => {
                        oModel.create("/Headers", payload, {
                            success: resolve,
                            error: reject
                        });
                    });
                    let aPRItems = oAppModel.getProperty("/prItems");

                    if (!aPRItems) {
                        aPRItems = [];
                    } else if (!Array.isArray(aPRItems)) {
                        aPRItems = [aPRItems];
                    }

                    aPRItems.forEach(function (pr) {
                        pr.prNumber = oData.ID;
                    });

                    oAppModel.setProperty("/prItems", aPRItems);

                    oAppModel.setProperty("/Header/ID", oData.ID);
                    oAppModel.setProperty("/Header/status_ID", sStatus);
                    oAppModel.setProperty("/Header/statusDesc", sStatus === "01" ? "Draft" : "Submitted");

                    oView.setBusy(false);

                    MessageBox.success(
                        sStatus === "01" ? "Draft saved successfully" : "Submitted successfully",
                        {
                            onClose: function () {
                                this.getOwnerComponent().getRouter().navTo("RouteDetail", {
                                    ID: oData.ID
                                });
                            }.bind(this)
                        }
                    );
                } else {
                    await new Promise((resolve, reject) => {
                        oModel.update(`/Headers('${oHeader.ID}')`, payload, {
                            success: resolve,
                            error: reject
                        });
                    });

                    oAppModel.setProperty("/Header/status_ID", sStatus);
                    oAppModel.setProperty("/Header/statusDesc", sStatus === "01" ? "Draft" : "Submitted");

                    oView.setBusy(false);

                    if (sStatus === "02") {
                        await this._triggerWorkflow(oHeader);
                        MessageToast.show("Submitted successfully");
                        oAppModel.setProperty("/Mode", "Display");
                    } else {
                        MessageBox.success("Draft saved successfully", {
                            onClose: function () {
                                this.getOwnerComponent().getRouter().navTo("RouteView1");
                            }.bind(this)
                        });
                    }
                    if (sStatus === "02") {
                        this._loadData(oHeader.ID);
                    }
                }

            } catch (err) {
                oView.setBusy(false);
                console.error("ERROR updating Header:", err);
                MessageBox.error("Operation failed. Please try again.");
            }
        },
        onSupplierChange: function (oEvent) {

            var sValue = oEvent.getSource().getSelectedKey();
            var oModel = this.getOwnerComponent().getModel("appModel");

            if (sValue === "Local") {
                oModel.setProperty("/Header/vendor/country", "IND");
            } else {
                oModel.setProperty("/Header/vendor/country", "");
            }
        },
        onFileChange: function (oEvent) {

            var aFiles = oEvent.getParameter("files");

            if (!aFiles || aFiles.length === 0) {
                return;
            }

            var oFile = aFiles[0];
            var oModel = this.getOwnerComponent().getModel("appModel");

            var reader = new FileReader();

            reader.onload = function (e) {

                var aAttachments = oModel.getProperty("/attachments") || [];

                var exists = aAttachments.some(a => a.fileName === oFile.name);

                if (exists) {
                    sap.m.MessageBox.warning("File already added");
                    return;
                }

                aAttachments.push({
                    fileName: oFile.name,
                    mediaType: oFile.type,
                    content: e.target.result.split(",")[1]
                });

                oModel.setProperty("/attachments", aAttachments);

            }.bind(this);

            reader.readAsDataURL(oFile);

            this.byId("fileUploader").setValue("");
        },

        onDeleteFile: function (oEvent) {

            var oModel = this.getOwnerComponent().getModel("appModel");
            var aAttachments = oModel.getProperty("/attachments");

            var oItem = oEvent.getSource().getParent().getParent();
            var iIndex = oItem.getBindingContext("appModel").getPath().split("/").pop();

            sap.m.MessageBox.confirm("Are you sure you want to delete this file?", {
                actions: [sap.m.MessageBox.Action.YES, sap.m.MessageBox.Action.NO],
                onClose: function (sAction) {

                    if (sAction === sap.m.MessageBox.Action.YES) {

                        aAttachments.splice(iIndex, 1);
                        oModel.setProperty("/attachments", aAttachments);

                        sap.m.MessageToast.show("File deleted successfully");
                    }
                }
            });
        },
        onDownloadFile: function (oEvent) {

            var oContext = oEvent.getSource().getBindingContext("appModel");
            var oData = oContext.getObject();

            var link = document.createElement("a");
            link.href = "data:" + oData.mediaType + ";base64," + oData.content;
            link.download = oData.fileName;
            link.click();
        },
        onAddPRItem: function () {
            var oModel = this.getOwnerComponent().getModel("appModel");
            var aItems = oModel.getProperty("/prItems") || [];

            aItems.push({
                fpalCode: "",
                fpalDesc: "",
                prNumber: this.getView().getModel("appModel").getProperty("/Header/ID") || "",
                itemNumber: "",
                materialNumber: "",
                quantity: 0
            });

            oModel.setProperty("/prItems", aItems);
            MessageToast.show("PR Item added");
        },
        onDeletePRItem: function () {
            var oTable = this.byId("prTable");
            var oModel = this.getOwnerComponent().getModel("appModel");
            var aSelected = oTable.getSelectedItems();

            if (aSelected.length === 0) {
                MessageToast.show("Select at least one PR item");
                return;
            }

            var aItems = oModel.getProperty("/prItems");

            var aIndexes = aSelected.map(function (item) {
                return oTable.indexOfItem(item);
            });

            aIndexes.sort((a, b) => b - a).forEach(i => aItems.splice(i, 1));

            oModel.setProperty("/prItems", aItems);
            MessageToast.show("PR Item(s) deleted");
        },
        onFpalDescChange: function (oEvent) {
            var oInput = oEvent.getSource();
            var sValue = oEvent.getParameter("value");

            if (!/^[A-Za-z\s]*$/.test(sValue)) {
                oInput.setValueState("Error");
                oInput.setValueStateText("Only letters allowed");
            } else {
                oInput.setValueState("None");
            }
        },
        _triggerWorkflow: async function (oHeader) {
            debugger
            const oModel = this.getOwnerComponent().getModel();

            try {
                await new Promise((resolve, reject) => {
                    oModel.callFunction("/triggerWorkflow", {
                        method: "POST",
                        urlParameters: {
                            ID: oHeader.ID,
                            vendorName: oHeader.vendorName || "",
                            comments: oHeader.overallComments || "",
                            Status: "SUBMITTED"
                        },
                        success: resolve,
                        error: reject
                    });
                });

                

            } catch (err) {
                console.error("Workflow Error:", err);
                sap.m.MessageBox.error("Workflow triggering failed");
            }
        },
        onNavBack: function () {
            this.getOwnerComponent().getRouter().navTo("RouteView1");
        }

    });
});