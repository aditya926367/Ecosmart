import requests

# URL of your AI API
url = "http://127.0.0.1:8000/predict"

# Use any image file in your project (replace the path with an actual image)
files = {'file': open("C:/Users/Acer/Desktop/EcoSmart/ai/model/sample.jpg", "rb")}

# Send image to AI API
response = requests.post(url, files=files)

# Show AI response
print(response.json())
