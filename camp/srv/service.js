const cds = require('@sap/cds');
const axios = require('axios');

module.exports = function () {

    const { Log, Headers, Items, Vendors, Attachments, PRItems } = this.entities;


    this.before("CREATE", "Headers", async (req) => {


        const sNextID = await generateHDRSequence(req);

        req.data.ID = sNextID;
        req.data.status_ID = "01";
        if (!req.data.createdBy) req.data.createdBy = "USER";


        if (!req.data.items || req.data.items.length === 0) {
            req.error(400, "Add at least one item");
        }
        if (!req.data.prItems || req.data.prItems.length === 0) {
            req.error(400, "Add at least one PR item");
        }
        if (!req.data.vendor) {
            req.error(400, "Vendor details are required");
        }

        return req;
    });

    async function generateHDRSequence(req) {

        const lastEntry = await cds.tx(req).run(
            SELECT.one.from(Headers).orderBy("ID desc")
        );

        if (lastEntry && lastEntry.ID) {
            const sLastNumber = lastEntry.ID.replace("HDR", "");
            const iNext = parseInt(sLastNumber, 10) + 1;
            return "HDR" + iNext.toString().padStart(4, "0");
        } else {
            return "HDR0001";
        }
    }

    this.before("UPDATE", "Headers", async (req) => {
        if (!req.data.ID) {
            req.error(400, "ID is required for update");
        }
    });

    this.on("triggerWorkflow", async (req) => {

        try {
            console.log("REQ DATA:", req.data);

            let data = req.data;

            if (typeof data === "string") {
                data = JSON.parse(data);
            }

            if (!Array.isArray(data)) {
                data = [data];
            }

            if (!data[0].attachments || data[0].attachments.length === 0) {
                req.error(400, "Attachment is mandatory before submit");
            }

            const oauthUrl = process.env.authUrl;
            const clientId = process.env.ClientId;
            const clientSecret = process.env.ClientSecret;
            const workflowUrl = process.env.WorkFlowUrl;
            const definitionId = process.env.definitionId;

            const token = await _fetchJwtToken(oauthUrl, clientId, clientSecret);

            const headers = {
                Authorization: "Bearer " + token,
                "Content-Type": "application/json",
                Accept: "application/json"
            };

            // ================= DB UPDATE =================
            for (let item of data) {

                await UPDATE(Headers)
                    .set({ status_ID: "02" })
                    .where({ ID: item.ID });

                await INSERT.into(Log).entries({
                    ID: cds.utils.uuid(),
                    header_ID: item.ID,
                    action: "SUBMITTED",
                    userID: "SYSTEM",
                    comments: item.comments || "",
                    approvalLevel: "LEVEL1",
                    timestamp: new Date()
                });

                item.Status = "SUBMITTED";
            }

            // ================= WORKFLOW PAYLOAD =================
            const payload = {
                definitionId: definitionId,
                context: {
                    id: data[0].id,
                    vendorName: data[0].vendorName || "",
                    comments: data[0].comments || "",
                    Status: "SUBMITTED"
                }
            };

            console.log("FINAL PAYLOAD:", payload);
            console.log("WORKFLOW URL:", workflowUrl);

            // ================= WORKFLOW CALL =================
            const response = await axios.post(workflowUrl, payload, { headers });

            console.log("WORKFLOW RESPONSE:", response.data);

            return {
                message: `Workflow triggered successfully (${data.length} record)`
            };

        } catch (error) {

            console.error("Workflow Error:", error);

            if (error.response) {
                console.error("Response Data:", error.response.data);
                console.error("Status:", error.response.status);
            }

            req.error(500, error.message);
        }
    });
};

