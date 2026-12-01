function showErrMessage(elem, html) {
    let message = document.createElement('div');
    message.classList.add("input-error");


    message.textContent = html;
    elem.append(message);


    const resizeErrMessage = () => {
        const coords = elem.getBoundingClientRect();
        message.style.left = (window.scrollX + coords.left + (elem.offsetWidth - message.offsetWidth) / 2) + "px";
        message.style.top = (window.scrollY + coords.bottom + 10) + "px";
    };
    resizeErrMessage();
    window.addEventListener('resize', resizeErrMessage);

    setTimeout(() => {
        window.removeEventListener('resize', resizeErrMessage);
        message.remove();
    }, 3000);
}

class EmptyError extends Error {
    constructor(target) {
        let itemName = "undefined object";

        if (typeof target === 'string') {
            itemName = target;
        } else if (target && typeof target === 'object' && target.name) {
            itemName = target.name;
        }

        super(`${itemName} is empty`);
        this.name = "EmptyError";
    }
}

class DefinitionError extends Error {
    constructor(target) {
        super(`${target} is outside definition`);
        this.name = "DefinitionError";
    }
}

class PointWrapper {
    name = "points";

    constructor(points) {
        this.points = points;
    }
}

class Point {
    date;
    scriptTime;
    isHit;

    constructor(x, y, r) {
        this.x = x;
        this.y = y;
        this.r = r;
    }

    static from(x, y, r, hit, date, scriptTime) {
        let point = new Point(x, y, r);
        return point.setDate(date).setScriptTime(scriptTime).setHit(hit);
    }

    equalsXY(other) {
        if (other instanceof Point) {
            return this.x === other.x && this.y === other.y;

        } else throw new TypeError(`${other} must be a Point`);
    }

    isHitFunc(r = this.r) {
        const x = this.x;
        const y = this.y;

        if (x >= 0 && y <= 0) {
            return x - y <= r;
        } else if (x <= 0 && y >= 0) {
            return x * x + y * y <= (r / 2) * (r / 2);
        } else if (x <= 0 && y <= 0) {
            return x >= -r && y >= -r / 2;
        } else return false;

    }

    setDate(value) {
        this.date = typeof value === "number" ? value : Date.parse(value);
        return this;
    }

    setScriptTime(scriptTime) {
        this.scriptTime = scriptTime;
        return this;
    }

    setHit(hit) {
        this.isHit = hit;
        return this;
    }
}

class Canvas {
    localStoragePoolName = "points-1";
    X_VALUES = [-5, -4, -3, -2, -1, 0, 1, 2, 3];
    R_VALUES = [1, 1.5, 2, 2.5, 3];
    Y_MIN = -5;
    Y_MAX = 3;

    constructor(canvas) {
        this.SIZE = canvas.width;
        this.CENTER = this.SIZE / 2;
        this.scale = this.SIZE / 7; // todo можно менять, если точки вылезают за область видимости
        this.R = this.loadR();
        this.points_pool = this.loadPoints();
        this.table = new ResultTable(this.points_pool);
        this.redraw(canvas, this.R, this.points_pool);

        const form = document.querySelector('form');
        const xButtons = form.querySelectorAll('button[name="data-x"]');

        for (const button of xButtons) {
            button.classList.add('toggle-off');
            button.addEventListener('click', (e) => {
                this.toggleButton(e.target);
            });
        }

        form.addEventListener('submit', (event) => {
            event.preventDefault();

            let listX = [];
            for (const button of xButtons) {
                if (button.classList.contains('toggle-on')) {
                    listX.push(button.value);
                }
            }
            const strY = document.getElementById("data-y").value;
            const strR = document.getElementById("data-r").value;

            this.validate(strR, listX, strY)
                .then(data => this.send(...data))
                .then(response => this.createPointsFromResponse(response))
                .then(([points, r]) => {
                    this.table.addPoints(points);
                    this.redraw(canvas, r, this.points_pool);
                })
                .catch(error => {
                    console.error(error);
                });
        });
        document.getElementById("data-r").addEventListener("change", (e) => {
            this.saveR(+e.target.value);
            this.redraw(canvas, this.R, this.points_pool);
        });

        this.buttonRgbShadow(0, document.querySelector(".rgb-box"));
    }

    toggleButton(button) {
        if (button.classList.contains("toggle-on")) {
            button.classList.toggle("toggle-on", false);
            button.classList.toggle("toggle-off", true);
        } else {
            button.classList.toggle("toggle-on", true);
            button.classList.toggle("toggle-off", false);
        }
    }

    buttonRgbShadow(angle, button) {
        angle = angle === 360 ? 0 : angle + 4;
        setTimeout(() => {
            button.style.boxShadow = `1px 1px hsl(${angle} 100% 50%)`;
            this.buttonRgbShadow(angle, button);
        }, 700);
    }

    drawCanvas(canvas, r) {
        const ctx = canvas.getContext("2d");
        const SIZE = this.SIZE;
        const CENTER = this.CENTER;
        ctx.font = "14px sans-serif";
        ctx.fillStyle = "black";

        ctx.save();
        // figures
        ctx.fillStyle = "#3399ff";

        ctx.beginPath();
        ctx.moveTo(this.toXPix(0), this.toYPix(0));
        ctx.lineTo(this.toXPix(r), this.toYPix(0));
        ctx.lineTo(this.toXPix(0), this.toYPix(-r));
        ctx.closePath();
        ctx.fill();

        ctx.fillRect(
            this.toXPix(-r),
            this.toYPix(0),
            r * this.scale,
            (r / 2) * this.scale);

        ctx.beginPath();
        ctx.moveTo(this.toXPix(0), this.toYPix(0));
        ctx.arc(
            this.toXPix(0),
            this.toYPix(0),
            (r / 2) * this.scale,
            -Math.PI / 2,
            Math.PI,
            true);
        ctx.closePath();
        ctx.fill();

        //background lines
        ctx.restore();
        ctx.lineWidth = 1.5;

        ctx.beginPath();
        ctx.moveTo(0, CENTER);
        ctx.lineTo(SIZE, CENTER);
        ctx.moveTo(CENTER, SIZE);
        ctx.lineTo(CENTER, 0);
        ctx.stroke();
        //x arrow
        ctx.beginPath();
        ctx.moveTo(SIZE, CENTER);
        ctx.lineTo(SIZE - 8, CENTER - 4);
        ctx.moveTo(SIZE, CENTER);
        ctx.lineTo(SIZE - 8, CENTER + 4);
        ctx.stroke();
        //y arrow
        ctx.beginPath();
        ctx.moveTo(CENTER, 0);
        ctx.lineTo(CENTER - 4, 8);
        ctx.moveTo(CENTER, 0);

        ctx.lineTo(CENTER + 4, 8);
        ctx.stroke();

        //bc letters
        ctx.fillText("x", SIZE - 14, CENTER - 10);
        ctx.fillText("y", CENTER + 10, 14);

        const marks = [
            [r, "R"],
            [r / 2, "R/2"],
            [-r / 2, "-R/2"],
            [-r, "-R"],
        ];

        ctx.save();
        //bc ticks x
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        for (const [value, label] of marks) {
            const x = this.toXPix(value);
            ctx.beginPath();
            ctx.moveTo(x, CENTER - 4);
            ctx.lineTo(x, CENTER + 4);
            ctx.stroke();
            ctx.fillText(label, x, CENTER - 8);
        }

        //bc ticks y
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        for (const [value, label] of marks) {
            const y = this.toYPix(value);
            ctx.beginPath();
            ctx.moveTo(CENTER - 4, y);
            ctx.lineTo(CENTER + 4, y);
            ctx.stroke();
            ctx.fillText(label, CENTER + 8, y);
        }

        ctx.restore();
    }


    toXPix(x) {
        return this.CENTER + x * this.scale;
    }

    toYPix(y) {
        return this.CENTER - y * this.scale;
    }

    drawPoints(canvas, points, r) {
        if (this.validatePoints(points)) {
            let uniquePoints = this.getUniquePoints(points);
            const ctx = canvas.getContext("2d");
            for (let point of uniquePoints) {

                ctx.beginPath();
                ctx.arc(this.toXPix(point.x), this.toYPix(point.y), 3, 0, Math.PI * 2);
                if (point.isHitFunc(r)) {
                    ctx.fillStyle = "red";
                } else {
                    ctx.fillStyle = "black";
                }
                ctx.fill();
            }
        }
    }

    getUniquePoints(points) {
        let filtered = [];
        for (let point of points) {
            if (!filtered.some(p => p.equalsXY(point))) {
                filtered.push(point);
            }
        }
        return filtered;
    }

    validatePoints(points) {
        if (!Array.isArray(points)) {
            throw new TypeError("Points must be an array");
        }

        for (let i = 0; i < points.length; i++) {
            if (!(points[i] instanceof Point)) {
                throw new TypeError(
                    `Element at index ${i} must be an instance of Point`,
                );
            }
        }

        return true;
    }

    // note возможно поправить
    async createPointsFromResponse(response) {
        let obj = await response.json();


        let resultPoints = [];
        let resultR;
        for (let rawPoint of obj.points) {
            if (!resultR) resultR = rawPoint.r;
            resultPoints.push(Point.from(
                rawPoint.x,
                rawPoint.y,
                rawPoint.r,
                rawPoint.isHit,
                obj.date,
                obj.workingTime));
        }
        this.points_pool.push(...resultPoints);
        this.savePoints();
        return [resultPoints, resultR];
    }

    async createPoints(listX, y, r) {
        let point;
        let points = [];
        for (let x of listX) {
            point = new Point(x, y, r);
            points.push(point);
        }

        this.points_pool.push(...points);
        this.savePoints();
        return [points, r];
    }

    redraw(canvas, r, points) {
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, this.SIZE, this.SIZE);
        this.drawCanvas(canvas, r);
        this.drawPoints(canvas, points, r);
        return points;
    }

    isValidStoredPoint(p) {
        return p !== null
            && typeof p === "object"
            && this.X_VALUES.includes(p.x)
            && Number.isFinite(p.y) && p.y >= this.Y_MIN && p.y <= this.Y_MAX
            && this.R_VALUES.includes(p.r)
            && typeof p.isHit === "boolean"
            && Number.isFinite(p.date)
            && Number.isFinite(p.scriptTime) && p.scriptTime >= 0;
    }

    async validate(strR, strListX = ["0"], strY = "0") {
        let errStr = '';
        let fieldSet = document.getElementById("data-x");

        if (strListX.length !== 0) {

            let listX = strListX.map(x => +x);

            for (let x of listX) {
                if (!this.X_VALUES.includes(x)) {
                    errStr += `x=${x} is outside the definition`;
                    showErrMessage(fieldSet, errStr);
                    throw new TypeError(errStr);
                }
            }

            let y;
            fieldSet = document.querySelector("form label");
            if (typeof strY === "string") {
                if (Number.isFinite(Number(strY)) && strY !== "") {
                    y = +strY;
                    if (this.Y_MIN > y || y > this.Y_MAX) {
                        errStr = `y=${y} is outside the definition`;
                        showErrMessage(fieldSet, errStr);
                        throw new TypeError(errStr);
                    }

                } else {
                    errStr = `y=${strY} cannot be converted to number`;
                    showErrMessage(fieldSet, errStr);
                    throw new TypeError(errStr);
                }

            } else {
                errStr = `y=${strY} must be a string`;
                showErrMessage(fieldSet, errStr);
                throw new TypeError(errStr);
            }

            let r = this.parseR(strR);

            return [listX, y, r];

        } else {
            showErrMessage(fieldSet, "At least one option must be chosen");
            throw new EmptyError("listX");
        }
    }

    parseR(strR) {
        if (Number.isFinite(Number(strR)) && strR !== "") {
            strR = +strR;
            let errStr = '';
            if (!this.R_VALUES.includes(strR)) {
                errStr += `r=${strR} is outside the definition`;
                showErrMessage(document.getElementById("data-r"), errStr);
                throw new DefinitionError(strR);
            }
            return strR;
        } else throw new TypeError(`r=${strR} is not a number`);

    }

    saveR(r) {
        try {
            this.R = this.parseR(r);
            localStorage.setItem("r", JSON.stringify(r));
        } catch (e) {
            if (!(e instanceof TypeError)) console.error("Unable to save", e);
        }
    }

    savePoints() {
        try {
            localStorage.setItem(this.localStoragePoolName, JSON.stringify(this.points_pool));
        } catch (e) {
            console.error("Unable to save", e);
        }
    }

    loadR() {
        const raw = localStorage.getItem("r");
        try {
            if (raw === null) {
                return 1;
            }
            const r = this.parseR(raw);
            document.getElementById("data-r").value = r;

            return r;

        } catch (error) {
            console.error(error);
            return 1;
        }
    }

    loadPoints() {
        try {
            const raw = localStorage.getItem(this.localStoragePoolName);
            if (raw === null) {
                return [];
            }
            const data = JSON.parse(raw);
            if (!Array.isArray(data)) {
                return [];
            }
            const valid = data.filter(p => this.isValidStoredPoint(p));

            return valid.map(p => Point.from(p.x, p.y, p.r, p.isHit, p.date, p.scriptTime));
        } catch (error) {
            console.error(error);
            return [];
        }
    }

    async send(listX, y, r) {
        let requestPoints = [];
        for (let x of listX) {
            requestPoints.push(new Point(x, y, r));
        }

        return AjaxHandler.jQueryHandler(new PointWrapper(requestPoints));
    }

}

class AjaxHandler {
    static URL = "/fcgi-bin/";
    static method = "POST";
    static contentType = "application/json;charset=utf-8";

    static async fetchHandle(pointWrapper) {
        return await fetch(this.URL, {
            method: this.method,
            headers: {
                'Content-Type': this.contentType,
            },
            body: JSON.stringify(pointWrapper),
        });
    }
    static toResponse(status, statusText, headers, body) {
        return new Response(body, {
            status: status,
            statusText: statusText,
            headers: headers,
        });
    }

    static parseHeaders(rawHeaders) {
        const headers = new Headers();
        (rawHeaders ?? "")
            .trim()
            .split(/\r?\n/)
            .filter(line => line.includes(":"))
            .forEach(line => {
                const i = line.indexOf(":");
                headers.append(line.slice(0, i).trim(), line.slice(i + 1).trim());
            });
        return headers;
    }

    static xhrHandle(pointWrapper) {
        return new Promise(resolve => {
            let xhr = new XMLHttpRequest();
            xhr.open(this.method, this.URL);
            xhr.responseType = "text";
            xhr.setRequestHeader("Content-type", this.contentType);

            xhr.onload = () => resolve(this.toResponse(
                xhr.status, xhr.statusText,
                this.parseHeaders(xhr.getAllResponseHeaders()),
                xhr.response));

            xhr.send(JSON.stringify(pointWrapper));
        });
    }

    static async jQueryHandler(pointWrapper) {
        const jqXHR = $.ajax({
            url: this.URL,
            method: this.method,
            contentType: this.contentType,
            data: JSON.stringify(pointWrapper),
            dataType: "text",
        });
        try {
            await jqXHR;
        } catch (e) {
            if (jqXHR.status === 0) {
                throw new TypeError("Network request failed");
            }
        }

        return this.toResponse(
            jqXHR.status, jqXHR.statusText,
            this.parseHeaders(jqXHR.getAllResponseHeaders()),
            jqXHR.responseText);
    };
}

class ResultTable {
    workingTimeMultiplier = 1_000_000;

    constructor(points) {
        this.tbody = document.querySelector("#result-table tbody");
        points.forEach(p => this.addPoint(p));
    }

    addPoint(point) {
        const row = document.createElement("tr");
        const pointData = [
            point.x,
            point.y,
            point.r,
            null,
            new Date(point.date).toLocaleString("ru-RU"),
            +(point.scriptTime / this.workingTimeMultiplier).toFixed(3),
        ];

        for (let value of pointData) {
            let td = document.createElement("td");
            if (value !== null) {
                td.innerText = value;
            }
            row.append(td);
        }
        row.querySelector("td:nth-child(4)").classList.add(point.isHit ? "hit" : "miss");
        this.tbody.prepend(row);
    };

    addPoints(points) {
        for (const point of points) {
            this.addPoint(point);
        }
    }
}

new Canvas(document.getElementById("graphic"));


