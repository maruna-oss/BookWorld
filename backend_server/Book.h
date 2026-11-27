#pragma once
#include <string>
struct Book {
    int id = 0;
    std::string title, author, genre, description, cover;
    std::string toJson() const;
    std::string toFileLine() const;
    static Book fromFileLine(const std::string& line);
};
