import { Upload, FileText, ArrowRightCircle, Download } from "lucide-react";
import { useRef, useState } from "react";

export default function Frontpage() {
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [previewURL, setPreviewUrl] = useState("");
  const [outputFormat, setOutputFormat] = useState("PDF");
  const [downloadUrl, setDownloadUrl] = useState("");

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    setFile(selectedFile);

    if (selectedFile && selectedFile.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(selectedFile));
    } else if (selectedFile && selectedFile.type === "application/pdf") {
      setPreviewUrl(URL.createObjectURL(selectedFile));
    } else {
      setPreviewUrl("");
    }
  };

  const handleClick = () => {
    fileInputRef.current.click();
  };

  const handleConvert = async () => {
    if (!file) return alert("Please select a file");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("outputFormat", outputFormat);

    try {
      const res = await fetch("http://localhost:5000/convert", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (data.downloadUrl) {
        setDownloadUrl(data.downloadUrl);
      } else {
        alert("Conversion failed");
      }
    } catch (error) {
      console.error("Error:", error);
      alert("Something went wrong");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex flex-col">
      
      <header className="w-full p-5 flex justify-between items-center bg-gray-900/50 backdrop-blur-md border-b border-gray-700">
        <h1 className="text-2xl font-extrabold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
          Luis Pro Converter
        </h1>
      </header>

    
      <main className="flex-1 flex items-center justify-center px-6">
        <div className="max-w-2xl w-full text-center">
          <h2 className="text-5xl font-bold bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">
            Convert Files Effortlessly
          </h2>

          
          <div
            onClick={handleClick}
            className="mt-10 p-8 border-2 border-dashed border-gray-600 rounded-2xl bg-gray-900/60 hover:border-purple-400 transition cursor-pointer"
          >
            <Upload />
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
            />
            <p className="mt-3 text-gray-400">
              Drag & drop your files here <br />
              <span className="text-sm text-gray-500">or click to browse</span>
            </p>
          </div>

         
          {previewURL && (
            <div className="mt-6">
              {file?.type.startsWith("image/") ? (
                <img
                  src={previewURL}
                  alt="Preview"
                  className="mx-auto max-h-50 rounded-lg shadow-lg"
                />
              ) : file?.type === "application/pdf" ? (
                <iframe
                  src={previewURL}
                  className="mx-auto w-full h-60 rounded-lg"
                  title="PDF Preview"
                />
              ) : null}
            </div>
          )}

           
          <div className="mt-6">
            <label className="block mb-2 text-gray-300 font-medium">Convert To:</label>
            <select
              value={outputFormat}
              onChange={(e) => setOutputFormat(e.target.value)}
              className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-600 focus:border-purple-400 outline-none"
            >
              <option>PDF</option>
              <option>DOCX</option>
              <option>TXT</option>
              <option>JPG</option>
            </select>
          </div>

          
         <button
  onClick={handleConvert}
  className="mt-8 w-full flex items-center justify-center gap-2 
             bg-gradient-to-r from-purple-500 to-pink-500 py-4 
             rounded-xl font-semibold text-white shadow-lg 
             transition-all duration-300 ease-in-out
             hover:from-pink-500 hover:to-red-500 
             hover:scale-105 hover:shadow-pink-400/50"
>
  <FileText className="w-5 h-5" />
  Convert Now
  <ArrowRightCircle className="w-5 h-5" />
</button>


         
          {downloadUrl && (
            <a
              href={downloadUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center justify-center gap-2 bg-green-500 py-3 px-6 rounded-xl font-semibold text-white shadow-lg hover:bg-green-600 transition"
            >
              <Download className="w-5 h-5" />
              Download Converted File
            </a>
          )}
        </div>
      </main>
    </div>
  );
}
