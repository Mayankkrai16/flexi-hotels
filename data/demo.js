/* Sample snapshot taken from the original project. Not live prices. */
const HOTELS = [
 {
  "id": "goa-1",
  "name": "Treebo Sunheads",
  "city": "Goa",
  "dest": "goa",
  "stars": 3,
  "pop": 71,
  "img": "images/Goa/1.jpg",
  "prices": {
   "Booking.com": 2299,
   "Goibibo": 1942,
   "MakeMyTrip": 2149
  },
  "goibibo": "https://www.goibibo.com/hotels/hotel-details/?checkin=20250925&checkout=20250926&roomString=1-2-0&searchText=Treebo%20Sunheads&locusId=CTGOI&locusType=city&cityCode=CTGOI&cc=IN&_uCurrency=INR&vcid=8717279093827200968&mmtId=202108172041439410&sType=city"
 },
 {
  "id": "goa-2",
  "name": "Golden Tulip Goa Candolim",
  "city": "Goa",
  "dest": "goa",
  "stars": 4,
  "pop": 88,
  "img": "images/Goa/2.jpg",
  "prices": {
   "Booking.com": 3599,
   "Goibibo": 3065,
   "MakeMyTrip": 3399
  },
  "goibibo": "https://www.goibibo.com/hotels/hotel-details/?checkin=20250925&checkout=20250926&roomString=1-2-0&searchText=Golden%20Tulip%20Goa%20Candolim&locusId=CTGOI&locusType=city&cityCode=CTGOI&cc=IN&_uCurrency=INR&vcid=5801163250522061014&giHotelId=5801163250522061014&mmtId=201212121355059761&topHtlId=201212121355059761&sType=hotel"
 },
 {
  "id": "goa-3",
  "name": "SinQ Beach Resort",
  "city": "Goa",
  "dest": "goa",
  "stars": 3,
  "pop": 64,
  "img": "images/Goa/3.jpg",
  "prices": {
   "Booking.com": 1799,
   "Goibibo": 1517,
   "MakeMyTrip": 1749
  },
  "goibibo": "https://www.goibibo.com/hotels/hotel-details/?checkin=20250906&checkout=20250907&roomString=1-2-0&searchText=SinQ%20Beach%20Resort&locusId=CTGOI&locusType=city&cityCode=CTGOI&cc=IN&_uCurrency=INR&vcid=8717279093827200968&giHotelId=5489734261718422793&mmtId=200909011122329638&sType=city"
 },
 {
  "id": "mumbai-4",
  "name": "Eskay Resorts",
  "city": "Mumbai",
  "dest": "mumbai",
  "stars": 3,
  "pop": 59,
  "img": "images/Mumbai/1.jpg",
  "prices": {
   "Booking.com": 2999,
   "Goibibo": 2810,
   "MakeMyTrip": 3949
  },
  "goibibo": "https://www.goibibo.com/hotels/hotel-details/?checkin=20250925&checkout=20250926&roomString=1-2-0&searchText=Eskay%20Resorts&locusId=CTBOM&locusType=city&cityCode=CTBOM&cc=IN&_uCurrency=INR&vcid=4213513766539949483&giHotelId=3711009949672598278&mmtId=201709111329095285&sType=city"
 },
 {
  "id": "mumbai-5",
  "name": "Courtyard by Marriott Mumbai International Airport",
  "city": "Mumbai",
  "dest": "mumbai",
  "stars": 4,
  "pop": 92,
  "img": "images/Mumbai/2.jpg",
  "prices": {
   "Booking.com": 11899,
   "Goibibo": 11000,
   "MakeMyTrip": 12000
  },
  "goibibo": "https://www.goibibo.com/hotels/hotel-details/?checkin=20250925&checkout=20250926&roomString=1-2-0&searchText=Courtyard%20by%20Marriott%20Mumbai%20International%20Airport&locusId=CTBOM&locusType=city&cityCode=CTBOM&cc=IN&_uCurrency=INR&vcid=4213513766539949483&giHotelId=9079932919610564875&mmtId=201202131811458910&sType=city"
 },
 {
  "id": "mumbai-6",
  "name": "ICONIQA Hotel, Mumbai International Airport",
  "city": "Mumbai",
  "dest": "mumbai",
  "stars": 5,
  "pop": 81,
  "img": "images/Mumbai/3.jpg",
  "prices": {
   "Booking.com": 7199,
   "Goibibo": 6980,
   "MakeMyTrip": 7449
  },
  "goibibo": "https://www.goibibo.com/hotels/hotel-details/?checkin=20250925&checkout=20250926&roomString=1-2-0&searchText=ICONIQA%20Hotel,%20Mumbai%20International%20Airport&locusId=CTBOM&locusType=city&cityCode=CTBOM&cc=IN&_uCurrency=INR&vcid=4213513766539949483&giHotelId=6052882264764171600&mmtId=202504121328082397&sType=city"
 },
 {
  "id": "delhi-7",
  "name": "Radisson Blu Hotel",
  "city": "Delhi",
  "dest": "delhi",
  "stars": 5,
  "pop": 90,
  "img": "images/Delhi/1.jpg",
  "prices": {
   "Booking.com": 5399,
   "Goibibo": 5186,
   "MakeMyTrip": 5549
  },
  "goibibo": "https://www.goibibo.com/hotels/hotel-details/?checkin=20250925&checkout=20250926&roomString=1-2-0&searchText=Radisson%20Blu%20Hotel%20New%20Delhi%20Paschim%20Vihar&locusId=CTDEL&locusType=city&cityCode=CTDEL&cc=IN&_uCurrency=INR&vcid=2820046943342890302&giHotelId=8721723859945683034&filterData=HOTEL_PRICE_BUCKET|3000-6000|R&mmtId=201101141522264305&sType=city"
 },
 {
  "id": "delhi-8",
  "name": "Pride Plaza Hotel Aerocity",
  "city": "Delhi",
  "dest": "delhi",
  "stars": 5,
  "pop": 84,
  "img": "images/Delhi/2.jpg",
  "prices": {
   "Booking.com": 4299,
   "Goibibo": 4050,
   "MakeMyTrip": 4399
  },
  "goibibo": "https://www.goibibo.com/hotels/hotel-details/?checkin=20250925&checkout=20250926&roomString=1-2-0&searchText=Pride%20Plaza%20Hotel%20Aerocity%20New%20Delhi&locusId=CTDEL&locusType=city&cityCode=CTDEL&cc=IN&_uCurrency=INR&vcid=2820046943342890302&giHotelId=1823535198898957102&filterData=HOTEL_PRICE_BUCKET|3000-6000|R&mmtId=201511141311078070&sType=city"
 },
 {
  "id": "delhi-9",
  "name": "The Grand Orion",
  "city": "Delhi",
  "dest": "delhi",
  "stars": 3,
  "pop": 62,
  "img": "images/Delhi/3.jpg",
  "prices": {
   "Booking.com": 3899,
   "Goibibo": 3769,
   "MakeMyTrip": 4000
  },
  "goibibo": "https://www.goibibo.com/hotels/hotel-details/?checkin=20250925&checkout=20250926&roomString=1-2-0&searchText=The%20Grand%20Orion%20-%20Kailash%20Colony&locusId=CTDEL&locusType=city&cityCode=CTDEL&cc=IN&_uCurrency=INR&vcid=2820046943342890302&giHotelId=8063445875353909182&filterData=HOTEL_PRICE_BUCKET|3000-6000|R&mmtId=201208252013515606&sType=city"
 },
 {
  "id": "shimla-10",
  "name": "Shimla British Resort",
  "city": "Shimla",
  "dest": "shimla",
  "stars": 3,
  "pop": 68,
  "img": "images/Shimla/1.jpg",
  "prices": {
   "Booking.com": 3999,
   "Goibibo": 3700,
   "MakeMyTrip": 3849
  },
  "goibibo": "https://www.goibibo.com/hotels/hotel-details/?checkin=20250925&checkout=20250926&roomString=1-2-0&searchText=Shimla%20British%20Resort|Heritage%20Rooms&locusId=CTSLV&locusType=city&cityCode=CTSLV&cc=IN&_uCurrency=INR&vcid=1449073512565742573&giHotelId=5686335886579307809&mmtId=202001270016113266&sType=city"
 },
 {
  "id": "shimla-11",
  "name": "Hotel Willow Banks",
  "city": "Shimla",
  "dest": "shimla",
  "stars": 4,
  "pop": 73,
  "img": "images/Shimla/2.jpg",
  "prices": {
   "Booking.com": 5699,
   "Goibibo": 5549,
   "MakeMyTrip": 5649
  },
  "goibibo": "https://www.goibibo.com/hotels/hotel-details/?checkin=20250925&checkout=20250926&roomString=1-2-0&searchText=Hotel%20Willow%20Banks&locusId=CTSLV&locusType=city&cityCode=CTSLV&cc=IN&_uCurrency=INR&vcid=1449073512565742573&giHotelId=4098314048100585768&mmtId=200701120646243660&sType=city"
 },
 {
  "id": "shimla-12",
  "name": "Snow Valley Resorts",
  "city": "Shimla",
  "dest": "shimla",
  "stars": 3,
  "pop": 57,
  "img": "images/Shimla/3.jpg",
  "prices": {
   "Booking.com": 3149,
   "Goibibo": 2902,
   "MakeMyTrip": 3200
  },
  "goibibo": "https://www.goibibo.com/hotels/hotel-details/?checkin=20250925&checkout=20250926&roomString=1-2-0&searchText=Snow%20Valley%20Resorts%20(Centrally%20Heated)&locusId=CTSLV&locusType=city&cityCode=CTSLV&cc=IN&_uCurrency=INR&vcid=1449073512565742573&giHotelId=1953288179585905793&mmtId=201506011832595016&sType=city"
 }
];

/* Destinations with real (sample) hotel data. A searched place is "covered" if it lies within r km of a centre.
   Add an entry here + hotels with a matching "dest" to support a new destination – no new HTML page needed. */
const DESTINATIONS = [
  { id: "goa", name: "Goa", region: "Goa", country: "India", lat: 15.4909, lon: 73.8278, r: 60, img: "images/Goa/Goa.jpg" },
  { id: "mumbai", name: "Mumbai", region: "Maharashtra", country: "India", lat: 19.0760, lon: 72.8777, r: 25, img: "images/Mumbai/Mumbai.jpg" },
  { id: "delhi", name: "Delhi", region: "Delhi", country: "India", lat: 28.6139, lon: 77.2090, r: 25, img: "images/Delhi/Delhi.jpg" },
  { id: "shimla", name: "Shimla", region: "Himachal Pradesh", country: "India", lat: 31.1048, lon: 77.1734, r: 20, img: "images/Shimla/Shimla.jpg" }
];
