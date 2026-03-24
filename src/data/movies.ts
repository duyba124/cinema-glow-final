import dune2 from "@/assets/posters/dune2.jpg";
import kfp4 from "@/assets/posters/kfp4.jpg";
import godzilla from "@/assets/posters/godzilla.jpg";
import mai from "@/assets/posters/mai.jpg";
import latmat7 from "@/assets/posters/latmat7.jpg";
import civilWar from "@/assets/posters/civil-war.jpg";
import alien from "@/assets/posters/alien.jpg";
import joker2 from "@/assets/posters/joker2.jpg";
import trailblazer from "@/assets/posters/trailblazer.jpg";

export interface Movie {
  id: number;
  title: string;
  genre: string[];
  duration: string;
  rating: number;
  country: string;
  cast: string[];
  description: string;
  poster: string;
  heroImage?: string;
  trailerUrl?: string;
  isNowShowing: boolean;
  isComingSoon: boolean;
  isVietnamese?: boolean;
  releaseDate: string;
  ageRating: string;
}

export const movies: Movie[] = [
  {
    id: 1,
    title: "Dune: Part Two",
    genre: ["Sci-Fi", "Adventure", "Drama"],
    duration: "166 min",
    rating: 8.6,
    country: "USA",
    cast: ["Timothée Chalamet", "Zendaya", "Rebecca Ferguson", "Josh Brolin"],
    description: "Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family. Facing a choice between the love of his life and the fate of the known universe.",
    poster: dune2,
    heroImage: dune2,
    trailerUrl: "https://www.youtube.com/embed/Way9Dexny3w",
    isNowShowing: true,
    isComingSoon: false,
    releaseDate: "2024-03-01",
    ageRating: "PG-13",
  },
  {
    id: 2,
    title: "Kung Fu Panda 4",
    genre: ["Animation", "Action", "Comedy"],
    duration: "94 min",
    rating: 7.2,
    country: "USA",
    cast: ["Jack Black", "Viola Davis", "Bryan Cranston", "Awkwafina"],
    description: "Po is called to become the Spiritual Leader of the Valley of Peace. He must find and train a new Dragon Warrior while a powerful villain threatens the kung fu world.",
    poster: kfp4,
    heroImage: kfp4,
    trailerUrl: "https://www.youtube.com/embed/0MPKjEJj0p4",
    isNowShowing: true,
    isComingSoon: false,
    releaseDate: "2024-03-08",
    ageRating: "PG",
  },
  {
    id: 3,
    title: "Godzilla x Kong: The New Empire",
    genre: ["Action", "Sci-Fi", "Monster"],
    duration: "115 min",
    rating: 6.6,
    country: "USA",
    cast: ["Rebecca Hall", "Brian Tyree Henry", "Dan Stevens", "Kaylee Hottle"],
    description: "Two ancient titans, Godzilla and Kong, clash in an epic battle as humans unravel their intertwined origins and connection to Skull Island's mysteries.",
    poster: godzilla,
    heroImage: godzilla,
    trailerUrl: "https://www.youtube.com/embed/ODMJUzAPfic",
    isNowShowing: true,
    isComingSoon: false,
    releaseDate: "2024-03-29",
    ageRating: "PG-13",
  },
  {
    id: 4,
    title: "Mai",
    genre: ["Drama", "Romance"],
    duration: "134 min",
    rating: 8.1,
    country: "Vietnam",
    cast: ["Phương Anh Đào", "Tuấn Trần", "NSND Hồng Đào"],
    description: "A touching story about love, sacrifice, and redemption set in modern Vietnam. Mai, a young woman navigating between love and family duty, discovers the true meaning of happiness.",
    poster: mai,
    heroImage: mai,
    trailerUrl: "https://www.youtube.com/embed/TBRMu4KQJkI",
    isNowShowing: true,
    isComingSoon: false,
    isVietnamese: true,
    releaseDate: "2024-02-10",
    ageRating: "T16",
  },
  {
    id: 5,
    title: "Lật Mặt 7: Một Điều Ước",
    genre: ["Comedy", "Action", "Drama"],
    duration: "128 min",
    rating: 7.8,
    country: "Vietnam",
    cast: ["Lý Hải", "Minh Hà", "Quang Thắng", "Diệu Nhi"],
    description: "The seventh installment of Vietnam's beloved Lật Mặt series. A heartwarming story about wishes, family bonds, and the comedic chaos that unfolds when dreams come true.",
    poster: latmat7,
    heroImage: latmat7,
    trailerUrl: "https://www.youtube.com/embed/WFzJmTnwAi0",
    isNowShowing: true,
    isComingSoon: false,
    isVietnamese: true,
    releaseDate: "2024-04-26",
    ageRating: "T13",
  },
  {
    id: 6,
    title: "Civil War",
    genre: ["Action", "Thriller", "Drama"],
    duration: "109 min",
    rating: 7.3,
    country: "USA",
    cast: ["Kirsten Dunst", "Wagner Moura", "Stephen McKinley Henderson"],
    description: "A journey across a dystopian future America, where a team of journalists races against time to reach Washington D.C. before rebel factions descend upon the White House.",
    poster: civilWar,
    heroImage: civilWar,
    trailerUrl: "https://www.youtube.com/embed/0S5B5aRMBiQ",
    isNowShowing: true,
    isComingSoon: false,
    releaseDate: "2024-04-12",
    ageRating: "R",
  },
  {
    id: 7,
    title: "Alien: Romulus",
    genre: ["Sci-Fi", "Horror", "Thriller"],
    duration: "119 min",
    rating: 7.4,
    country: "USA",
    cast: ["Cailee Spaeny", "David Jonsson", "Archie Renaux"],
    description: "While scavenging the deep ends of a derelict space station, a group of young colonists come face to face with the most terrifying life form in the universe.",
    poster: alien,
    heroImage: alien,
    trailerUrl: "https://www.youtube.com/embed/5RDKD5cD34I",
    isNowShowing: false,
    isComingSoon: true,
    releaseDate: "2024-08-16",
    ageRating: "R",
  },
  {
    id: 8,
    title: "Joker: Folie à Deux",
    genre: ["Crime", "Drama", "Musical"],
    duration: "138 min",
    rating: 6.0,
    country: "USA",
    cast: ["Joaquin Phoenix", "Lady Gaga", "Brendan Gleeson"],
    description: "Arthur Fleck is institutionalized in Arkham awaiting trial for his crimes as Joker. While here, he finds love with fellow patient Harley Quinn.",
    poster: joker2,
    heroImage: joker2,
    trailerUrl: "https://www.youtube.com/embed/M13UEbXCq6o",
    isNowShowing: false,
    isComingSoon: true,
    releaseDate: "2024-10-04",
    ageRating: "R",
  },
  {
    id: 9,
    title: "Đặc Nhiệm Mã Danh Cobra",
    genre: ["Action", "Thriller"],
    duration: "112 min",
    rating: 7.5,
    country: "Vietnam",
    cast: ["Võ Thanh Hòa", "Lê Bảo Bình", "Hồ Thị Hà"],
    description: "An elite Vietnamese special forces unit goes undercover to dismantle a dangerous criminal syndicate threatening national security.",
    poster: trailblazer,
    heroImage: trailblazer,
    trailerUrl: "https://www.youtube.com/embed/example",
    isNowShowing: true,
    isComingSoon: false,
    isVietnamese: true,
    releaseDate: "2024-03-15",
    ageRating: "T18",
  },
];

export const cinemas = [
  { id: 1, name: "CGV Vincom Center Bà Triệu", city: "Hà Nội" },
  { id: 2, name: "CGV Aeon Mall Long Biên", city: "Hà Nội" },
  { id: 3, name: "Lotte Cinema Diamond", city: "Hà Nội" },
  { id: 4, name: "CGV Vincom Đồng Khởi", city: "Hồ Chí Minh" },
  { id: 5, name: "Galaxy Cinema Nguyễn Du", city: "Hồ Chí Minh" },
  { id: 6, name: "BHD Star Cineplex Vincom", city: "Hồ Chí Minh" },
  { id: 7, name: "CGV Aeon Mall Bình Dương", city: "Bình Dương" },
];

export const showtimes = [
  "09:00", "10:30", "13:00", "15:20", "17:45", "20:00", "22:15"
];

export const cities = ["Hà Nội", "Hồ Chí Minh", "Đà Nẵng", "Cần Thơ", "Hải Phòng", "Bình Dương"];
