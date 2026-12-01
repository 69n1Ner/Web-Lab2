import com.fastcgi.FCGIInterface;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.exc.InvalidFormatException;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.stream.Collectors;


public class Main {
    public static final JsonMapper mapper = new JsonMapper();
    private static final Logger logger = LogManager.getLogger(Main.class);

    public static void main(String[] args) {
        IResponseBody responseBody;
        int status;

        FCGIInterface fcgiInterface = new FCGIInterface();
        while (fcgiInterface.FCGIaccept() >= 0) {
            Instant date = Instant.now();
            long startTime = System.nanoTime();
            logger.info("startTime={}", startTime);
            String method = FCGIInterface.request.params.getProperty("REQUEST_METHOD");
            if ("POST".equals(method)) {
                try {
                    String requestBody = readRequestBody();
                    PointsWrapper points = mapper.readValue(requestBody, PointsWrapper.class);
                    HitChecker.validate(points.points());

                    for (Point point: points.points()){
                        point.setHit();
                    }

                    responseBody = new ResponsePoints(points);
                    status = 200;

                } catch (IOException ex) {
                    responseBody = new ResponseBodyError("failed to read request body");
                    status = 400;

                } catch (ValidateException e) {
                    responseBody = new ResponseBodyError(e.getMessage());
                    status = e.getStatus();
                } catch (InvalidFormatException e) {
                    List<JacksonException.Reference> path = e.getPath();
                    String field = path.isEmpty() ? "unknown" : path.get(path.size() - 1).getPropertyName();
                    status = 400;
                    responseBody = new ResponseBodyError("Неверное значение %s: %s; ожидалось: %s"
                            .formatted(field, e.getValue(),e.getTargetType()));
                } catch (JacksonException e){
                    status = 400;
                    responseBody = new ResponseBodyError("parsing error: "+ e.getMessage());
                } catch (RuntimeException e){
                    status = 500;
                    responseBody = new ResponseBodyError(e.getMessage()+ '\n' +
                            Arrays.stream(e.getStackTrace())
                                .map("%s\n"::formatted)
                                .collect(Collectors.joining()));
                }

                responseBody.setDate(date);
                long total = System.nanoTime() - startTime;
                responseBody.setWorkingTime(total);
                logger.info("total={}",total);
            }else {
                responseBody = new ResponseBodyError(method + " method prohibited");
                status = 405;
            }

            send(new Response(status,responseBody.toJsonString()));

        }
    }

    private static void send(Response response) {
        String stringResponse = """
                Status: %d
                Content-Type: %s
                Content-Length: %d
                
                %s
                """.formatted(response.getStatus()
                , response.getContentType()
                , response.getContentLength()
                , response.getBody()
        );

        System.out.println(stringResponse);
        System.out.flush();
    }

    private static String readRequestBody() throws IOException {
        FCGIInterface.request.inStream.fill();

        int contentLen = FCGIInterface.request.inStream.available();
        ByteBuffer buffer = ByteBuffer.allocate(contentLen);
        int readBytes = FCGIInterface.request.inStream.read(buffer.array(), 0, contentLen);

        byte[] requestBodyRaw = new byte[readBytes];
        buffer.get(requestBodyRaw);
        buffer.clear();

        return new String(requestBodyRaw, StandardCharsets.UTF_8);
    }


}
