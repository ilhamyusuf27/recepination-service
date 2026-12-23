# Recipenation-BackEnd

<div id="top"></div>

<!-- PROJECT LOGO -->
<br />
<div align="center">
  <a href="">
    <img src="https://res.cloudinary.com/dbi5h4hdg/image/upload/v1661404167/porto/Recipenation/logo_qrorgc.svg" alt="Logo" width="150px">
  </a>

  <h3 align="center">Recipenation BackEnd</h3>

  <p align="center">
    Create a Node.js app for building Recipenation RESTful APIs using Express.
    <br />
    <a href="#table-of-contents"><strong>Explore the docs »</strong></a>
    <br />
    <br />
    <a href="https://recipenation-app.herokuapp.com">View Web Service</a>
    ·
    <a href="https://github.com/ilhamyusuf27/rest-api-cafe-bunga/issues">Report Bug</a>
    ·
    <a href="https://github.com/ilhamyusuf27/rest-api-cafe-bunga/issues">Request Feature</a>
  </p>

</div>

<!-- TABLE OF CONTENTS -->

## Table of Contents

<details>
  <summary>Table of Contents</summary>
  <ol>
    <li>
      <a href="#about-the-project">About The Project</a>
      <ul>
        <li><a href="#built-with">Built With</a></li>
      </ul>
    </li>
    <li>
      <a href="#getting-started">Getting Started</a>
      <ul>
        <li><a href="#prerequisites">Prerequisites</a></li>
        <li><a href="#requirements">Requirements</a></li>
        <li><a href="#installation">Installation</a></li>
        <li><a href="#setup-env-example">Setup .env example</a></li>
      </ul>
    </li>
    <li><a href="#rest-api">REST API</a></li>
    <li><a href="#contributing">Contributing</a></li>
    <li><a href="#related-project">Related Project</a></li>
    <li><a href="#contributing">Contributing</a></li>
    <li><a href="#our-team">Contact</a></li>
    <li><a href="#license">License</a></li>
  </ol>
</details>

<!-- ABOUT THE PROJECT -->

## About The Project

Create a Node.js app for building MyCareer RESTful APIs using Express.

### Built With

This app was built with some technologies below:

- [Node.js](https://nodejs.org/en/)
- [Express.js](https://expressjs.com/)
- [JSON Web Tokens](https://jwt.io/)
- [PostgreSQL](https://www.postgresql.org/)
- and other

<p align="right">(<a href="#top">back to top</a>)</p>

<!-- GETTING STARTED -->

## Getting Started

### Prerequisites

This is an example of how to list things you need to use the software and how to install them.

- [Node.js](https://nodejs.org/en/download/)

### Requirements

- [Node.js](https://nodejs.org/en/)
- [Postman](https://www.getpostman.com/) for testing
- [Database](https://www.postgresql.org/)

### Installation

- Clone the Repo

```
git clone https://github.com/ilhamyusuf27/rest-api-cafe-bunga.git
```

- Go To Folder Repo

```
cd bypass-back-end
```

- Install Module

```
npm install
```

- Make a new database
- <a href="#setup-env-example">Setup .env</a>
- Type `npm run migrate` to create or update the tables
- Type `npm run seed` to add sample data (optional, development only)
- Type ` npm run dev` To Start Development
- Type ` npm run start` To Start Production

<p align="right">(<a href="#top">back to top</a>)</p>

### Setup .env example

Create .env file in your root project folder.

```env
# app
PORT=
ENV_MODE=
BASE_URL=
CORS_ORIGIN=
TRUST_PROXY=

# database (DATABASE_URL, or the separate values)
DATABASE_URL=
DB_USER=
DB_HOST=
DB_NAME=
DB_PASS=
DB_PORT=

# cloudinary
CLOUD_NAME=
CLOUD_KEY=
CLOUD_SECRET=

# jwt
SECRET_KEY=

# email
EMAIL=
PASS_EMAIL=
```

<p align="right">(<a href="#top">back to top</a>)</p>

## REST API

You can view my Postman collection [here]()
</br>
[![Run in Postman](https://run.pstmn.io/button.svg)](https://documenter.getpostman.com/view/20805281/VUr1GXwD)

<p align="right">(<a href="#top">back to top</a>)</p>

<!-- CONTRIBUTING -->

## Contributing

Contributions are what make the open source community such an amazing place to be learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

<p align="right">(<a href="#top">back to top</a>)</p>

## Related Project

:rocket: [`Backend Recipenation`](https://github.com/ilhamyusuf27/rest-api-cafe-bunga)

:rocket: [`Frontend Recipenation`](https://github.com/ilhamyusuf27/recipenation-next-js)

:rocket: [`API`](https://recipenation-app.herokuapp.com)

:rocket: [`Demo Recipenation`](https://recipenation.vercel.app/)

<p align="right">(<a href="#top">back to top</a>)</p>

## Our Team

<center>
  <table>
        <tr>
      <td align="center">
        <a href="https://github.com/ilhamyusuf27">
          <img width="100" src="https://avatars.githubusercontent.com/u/43610978?s=400&u=76c4f9fc270cb7cb6e82570927b32973161aa970&v=4" alt="Fandi"><br/>
          <sub><b>Ilham Yusuf Alghani</b></sub> <br/>
          <sub>Fullstack Website Developer</sub>
        </a>
      </td>
    <tr>
  </table>
</center>

<p align="right">(<a href="#top">back to top</a>)</p>

## License

Distributed under the [MIT](/LICENSE) License.

<p align="right">(<a href="#top">back to top</a>)</p>
