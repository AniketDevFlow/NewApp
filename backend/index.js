import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import fetch from "node-fetch";
import dotenv from "dotenv";
import multer from "multer";
import fs from "fs";
import FormData from "form-data";

const PORT = 5000;
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ dest: "uploads/" });

const CLOUDCONVERT_API_KEY = process.env.CLOUDCONVERT_API_KEY;
const CLOUDCONVERT_API_URL = "https://api.cloudconvert.com/v2";

const FileSchema = new mongoose.Schema({
  filename: String,
  mimetype: String,
  url: String,
  createdAt: { type: Date, default: Date.now }
});

const FileModel = mongoose.model("File", FileSchema);

mongoose
  .connect(process.env.DB_URL)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.log("❌ MongoDB Not Connected:", err.message));

app.get("/", (req, res) => {
  res.send("Welcome To HomePage");
});

app.post("/convert", upload.single("file"), async (req, res) => {
  try {
    const inputFile = req.file;
    const { outputFormat } = req.body;

    if (!inputFile) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const jobResponse = await fetch(`${CLOUDCONVERT_API_URL}/jobs`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CLOUDCONVERT_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tasks: {
          import: { operation: "import/upload" },
          convert: {
            operation: "convert",
            input: "import",
            output_format: outputFormat.toLowerCase(),
          },
          export: {
            operation: "export/url",
            input: "convert",
          },
        },
      }),
    });

    const jobData = await jobResponse.json();
    console.log("Created Job:", JSON.stringify(jobData, null, 2));

    if (!jobData.data) {
      return res.status(500).json({ error: "CloudConvert job creation failed" });
    }

    const uploadTask = jobData.data.tasks.find((t) => t.name === "import");
    if (!uploadTask?.result?.form) {
      return res
        .status(500)
        .json({ error: "Upload task missing from CloudConvert" });
    }

    const form = new FormData();
    Object.entries(uploadTask.result.form.parameters).forEach(([key, value]) => {
      form.append(key, value);
    });

    form.append("file", fs.createReadStream(inputFile.path), {
      filename: inputFile.originalname,
    });

    await fetch(uploadTask.result.form.url, {
      method: "POST",
      body: form,
    });

    fs.unlinkSync(inputFile.path);

    let finishedJob;
    while (true) {
      const checkRes = await fetch(
        `${CLOUDCONVERT_API_URL}/jobs/${jobData.data.id}`,
        {
          headers: { Authorization: `Bearer ${CLOUDCONVERT_API_KEY}` },
        }
      );
      const checkData = await checkRes.json();
      finishedJob = checkData.data;

      console.log("Job Status:", finishedJob.status);

      if (finishedJob.status === "finished") break;
      if (finishedJob.status === "error") {
        console.error("❌ Job failed:", JSON.stringify(finishedJob, null, 2));
        return res.status(500).json({ error: "CloudConvert job failed" });
      }
      await new Promise((r) => setTimeout(r, 2000));
    }

    const exportTask = finishedJob.tasks.find(
      (t) => t.operation === "export/url"
    );
    if (!exportTask?.result?.files?.length) {
      return res
        .status(500)
        .json({ error: "Export failed, no files returned" });
    }

    const fileUrl = exportTask.result.files[0].url;

    const newFile = new FileModel({
      filename: inputFile.originalname,
      mimetype: inputFile.mimetype,
      url: fileUrl,
    });
    await newFile.save();

    res.json({ downloadUrl: fileUrl });
  } catch (err) {
    console.error("❌ Conversion error:", err);
    res.status(500).json({ error: "Conversion failed" });
  }
});

app.listen(PORT, () => {
  console.log(` Server running at http://localhost:${PORT}`);
});
